"""Answering one question (spec §11.3, §11.6, §11.8): the answer cache, the per-IP hourly cap, the loop, logging.

Order: session, drivers and the live cutoff are checked; a cached answer (same normalised question, session, drivers,
laps, persona, page, lap and cutoff, grounding verified, under 7 days old) is returned without quota or an hourly question; otherwise the
per-IP cap applies, the loop runs with the persona's system prompt (Phase 8 design §7), and the question is logged in
ai_query_log with a keyed hash of the IP, never the IP.
"""

from __future__ import annotations

import hashlib
import hmac
import logging
import math
import os
import re
import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from app.ai.agent_loop import QUOTA_MESSAGE, AgentLoop, LoopResult
from app.ai.context import LIMITATIONS, cached_context, cached_cut_context, context_block
from app.ai.llm_client import ModelClient
from app.ai.prompts import ANSWER_VERSION, system_prompt
from app.ai.quota import Caps, choose_model, mark_exhausted, record_call
from app.ai.tools import ToolEnv, declarations, execute
from app.auth.limiter import RateLimiter
from app.utils.errors import ApiError, invalid, not_found

log = logging.getLogger(__name__)

CACHE_DAYS = 7


@dataclass(frozen=True)
class AiSettings:
    primary: str
    fallback: str
    primary_cap: int
    fallback_cap: int
    thinking_level: str
    grounding_retry: bool
    per_ip_hourly: int

    @classmethod
    def from_env(cls) -> "AiSettings":
        env = os.environ.get
        return cls(primary=env("GEMINI_MODEL", "gemini-3.8-flash"),
                   fallback=env("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite"),
                   primary_cap=int(env("AI_PRIMARY_DAILY_REQUEST_CAP", "16")),
                   fallback_cap=int(env("AI_FALLBACK_DAILY_REQUEST_CAP", "400")),
                   thinking_level=env("GEMINI_THINKING_LEVEL", "low"),
                   grounding_retry=env("AI_GROUNDING_RETRY", "true").strip().lower() in ("1", "true", "yes"),
                   per_ip_hourly=int(env("AI_PER_IP_HOURLY_CAP", "5")))

    @property
    def caps(self) -> Caps:
        return Caps(self.primary, self.fallback, self.primary_cap, self.fallback_cap)


class OverloadMemory:
    """Models that were overloaded (503 or timeout) in the last few minutes, so later questions go straight to
    the other model instead of waiting for the busy one again. In memory: the API runs one worker."""

    def __init__(self, cooldown_s: float = 300.0, clock=time.monotonic) -> None:
        self.cooldown_s, self.clock, self._until = cooldown_s, clock, {}

    def mark(self, model: str) -> None:
        self._until[model] = self.clock() + self.cooldown_s

    def busy(self) -> set[str]:
        now = self.clock()
        return {m for m, until in self._until.items() if until > now}


class DbQuota:
    """The loop's quota store, on the API's connection pool."""

    def __init__(self, pool: ConnectionPool, caps: Caps, overload: OverloadMemory | None = None) -> None:
        self.pool, self.caps, self.overload = pool, caps, overload or OverloadMemory()

    def choose(self, exclude: str | None = None) -> tuple[str, bool] | None:
        skip = {exclude} if exclude else set()
        with self.pool.connection() as conn:
            # Prefer a model that hasn't been overloaded lately; if every model has been, try them anyway.
            return (choose_model(conn, self.caps, exclude=skip | self.overload.busy())
                    or choose_model(conn, self.caps, exclude=skip))

    def overloaded(self, model: str) -> None:
        self.overload.mark(model)

    def record(self, model: str, usage: dict[str, int]) -> None:
        with self.pool.connection() as conn:
            record_call(conn, model, usage)

    def exhausted(self, model: str) -> None:
        with self.pool.connection() as conn:
            mark_exhausted(conn, model)


def normalise(question: str) -> str:
    """Square brackets become parentheses: they mark the cache key's own parts ([lap 30], [upto 9]), and a question
    must never spell one out (a full-race answer filed under a live key would tell lap-9 viewers who won)."""
    text = question.replace("[", "(").replace("]", ")")
    return re.sub(r"\s+", " ", text).strip().lower().rstrip("?.! ")


def _cache_key(question: str, laps: list[int], page: str | None, at_lap: int | None,
               history: Sequence[tuple[str, str]] = (), card: str | None = None, cutoff_lap: int | None = None) -> str:
    """Everything the prompt carries besides the session, drivers and persona, which have their own columns. A live
    cutoff has its own key, so a full-race answer (who won) is never served to someone watching lap 9."""
    key = normalise(question)
    if laps:
        key += f" [laps {','.join(str(n) for n in sorted(set(laps)))}]"
    if page is not None:
        key += f" [page {page}]"
    if at_lap is not None:
        key += f" [lap {at_lap}]"
    if card:
        key += f" [card {card}]"
    if cutoff_lap is not None:
        key += f" [upto {cutoff_lap}]"
    if history:
        earlier = "\n".join(f"{normalise(q)}\n{a.strip()}" for q, a in history)
        key += f" [after {hashlib.sha256(earlier.encode()).hexdigest()[:16]}]"
    return key


def known_history(history: Sequence[tuple], cutoff_lap: int | None) -> list[tuple[str, str]]:
    """The earlier (question, answer[, cutoff_lap]) turns a question may see. Without a cutoff, all of them. With one,
    only turns answered at that lap or earlier: a full-race turn (no cutoff) or a later lap's turn would carry the
    future ("Russell won") past every tool's cut."""
    kept = []
    for turn in history:
        question, answer, turn_cutoff = (*turn, None)[:3]
        if cutoff_lap is None or (turn_cutoff is not None and turn_cutoff <= cutoff_lap):
            kept.append((question, answer))
    return kept


def ip_hasher(secret: str | None):
    key = secret.encode() if secret else os.urandom(32)  # without a secret, hashes only match within one process
    return lambda ip: hmac.new(key, ip.encode(), hashlib.sha256).hexdigest()[:32]


def _evidence_and_limitations(tool_calls: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[str]]:
    evidence = [{"tool": c["name"], **c["result"].get("evidence", {})} for c in tool_calls
                if not c["is_error"] and c["result"].get("evidence")]
    notes = list(dict.fromkeys(n for c in tool_calls if not c["is_error"] for n in c["result"].get("limitations", [])))
    return evidence, notes or list(LIMITATIONS)


def _response(answer: str | None, message: str | None, tool_calls: list[dict[str, Any]], *, intent: str,
              grounding: dict[str, Any] | None, usage: dict[str, int], model: str | None, fallback_used: bool,
              persona: str, cached_at: Any = None, trace: dict[str, Any] | None = None,
              latency_ms: int = 0) -> dict[str, Any]:
    evidence, limitations = _evidence_and_limitations(tool_calls)
    return {"answer_markdown": answer, "message": message, "intent": intent, "tool_calls": tool_calls,
            "evidence": evidence, "limitations": limitations,
            "grounding": grounding or {"verified": False, "unverified_numbers": []}, "usage": usage, "model": model,
            "fallback_used": fallback_used, "cached": cached_at is not None, "cached_at": cached_at,
            "persona": persona, "latency_ms": latency_ms, "trace": trace}


def _cached(pool: ConnectionPool, session_key: int, drivers: list[int], key: str, persona: str,
            started: float) -> dict[str, Any] | None:
    with pool.connection() as conn:
        row = conn.cursor(row_factory=dict_row).execute(
            "SELECT created_at, intent, tool_calls, answer_markdown, grounding, model, fallback_used, trace "
            "FROM ai_query_log "
            "WHERE session_key = %s AND question_normalized = %s AND drivers = %s::smallint[] AND persona = %s "
            "AND answer_markdown IS NOT NULL AND (grounding->>'verified')::boolean AND answer_version = %s "
            "AND created_at > now() - make_interval(days => %s) ORDER BY created_at DESC LIMIT 1",
            (session_key, key, drivers, persona, ANSWER_VERSION, CACHE_DAYS)).fetchone()
    if row is None:
        return None
    return _response(row["answer_markdown"], None, row["tool_calls"], intent=row["intent"],
                     grounding=row["grounding"], usage={"input_tokens": 0, "output_tokens": 0, "model_calls": 0},
                     model=row["model"], fallback_used=row["fallback_used"], persona=persona,
                     cached_at=row["created_at"], trace=row["trace"],
                     latency_ms=round((time.perf_counter() - started) * 1000))


def _log(pool: ConnectionPool, *, session_key: int, drivers: list[int], question: str, key: str, persona: str,
         result: LoopResult, tool_calls: list[dict[str, Any]], grounding: dict[str, Any] | None, latency_ms: int,
         ip_hash: str, trace: dict[str, Any]) -> None:
    with pool.connection() as conn:
        conn.execute(
            "INSERT INTO ai_query_log (session_key, drivers, question, question_normalized, intent, tool_calls, "
            "answer_markdown, grounding, model, fallback_used, input_tokens, output_tokens, latency_ms, ip_hash, "
            "answer_version, persona, trace) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (session_key, drivers, question, key, result.intent, Jsonb(tool_calls), result.answer,
             Jsonb(grounding) if grounding else None, result.model, result.fallback_used,
             result.usage["input_tokens"], result.usage["output_tokens"], latency_ms, ip_hash, ANSWER_VERSION,
             persona, Jsonb(trace)))


def answer_question(pool: ConnectionPool, settings: AiSettings, client: ModelClient | None, limiter: RateLimiter,
                    hash_ip, *, session_key: int, question: str, drivers: list[int], laps: list[int], ip: str,
                    overload: OverloadMemory | None = None, persona: str = "fan", page: str | None = None,
                    at_lap: int | None = None, on_event: Callable[[dict[str, Any]], None] | None = None,
                    history: Sequence[tuple] = (), card: str | None = None,
                    cutoff_lap: int | None = None) -> dict[str, Any]:
    started = time.perf_counter()  # the origin of every timing in the trace
    prompt = system_prompt(persona)  # an unknown persona fails here, before the database or an hourly question
    drivers = sorted(set(drivers))
    with pool.connection() as conn:
        if conn.execute("SELECT 1 FROM sessions WHERE session_key = %s", (session_key,)).fetchone() is None:
            raise not_found(f"Session {session_key} is not in the database.")
        roster = {r[0] for r in conn.execute("SELECT driver_number FROM session_drivers WHERE session_key = %s",
                                             (session_key,))}
        total = (conn.execute("SELECT max(lap_number) FROM laps WHERE session_key = %s", (session_key,)).fetchone()[0]
                 if cutoff_lap is not None else None)
    if cutoff_lap is not None:
        if total is None or cutoff_lap > total:
            raise invalid(f"Lap {cutoff_lap} is beyond the last lap ({total or 0}).")
        if cutoff_lap == total:  # the chequered flag has fallen: the full race is known
            cutoff_lap = None
    history = known_history(history, cutoff_lap)
    unknown = [d for d in drivers if d not in roster]
    if unknown:
        raise invalid(f"Driver(s) {', '.join(map(str, unknown))} aren't in session {session_key}.")
    key = _cache_key(question, laps, page, at_lap, history, card, cutoff_lap)
    cached = _cached(pool, session_key, drivers, key, persona, started)
    if cached is not None:
        return cached
    if client is None:
        raise ApiError(503, "ai_not_configured", "The AI assistant isn't configured on this server (GEMINI_API_KEY).")
    wait = limiter.hit(ip)
    if wait is not None:
        seconds = max(1, math.ceil(wait))
        raise ApiError(429, "rate_limited", f"Question limit reached for now. Try again in {seconds // 60 + 1} min.",
                       headers={"Retry-After": str(seconds)})

    if on_event is not None:
        try:
            on_event({"step": "context"})
        except Exception:  # a broken listener never breaks the answer
            log.exception("an AI step listener failed")
    building = time.perf_counter()
    with pool.connection() as conn:
        ai, reused = cached_context(conn, session_key)
        if cutoff_lap is not None:
            ai, _ = cached_cut_context(conn, ai, cutoff_lap)
    context = context_block(ai, drivers, laps, page, at_lap, card, cutoff_lap)
    context_step = {"step": "context", "at_ms": round((building - started) * 1000),
                    "ms": round((time.perf_counter() - building) * 1000), "detail": {"cached": reused}}
    env = ToolEnv(pool, ai, cutoff_lap)
    loop = AgentLoop(client, DbQuota(pool, settings.caps, overload), lambda name, args: execute(name, args, env),
                     declarations=declarations(), thinking_level=settings.thinking_level,
                     grounding_retry=settings.grounding_retry, system_prompt=prompt, on_event=on_event)
    result = loop.run(question, context, history, t0=started)
    latency_ms = round((time.perf_counter() - started) * 1000)
    tool_calls = [{"name": o.name, "arguments": o.arguments, "result": o.result, "duration_ms": o.duration_ms,
                   "is_error": o.is_error} for o in result.tool_calls]
    grounding = ({"verified": result.grounding.verified, "unverified_numbers": result.grounding.unverified_numbers,
                  "checked": result.grounding.checked} if result.grounding else None)
    trace = {"timeline": [context_step, *result.timeline], "context": context, "follow_ups": len(history), "card": card,
             "run_ms": latency_ms}
    try:
        _log(pool, session_key=session_key, drivers=drivers, question=question, key=key, persona=persona,
             result=result, tool_calls=tool_calls, grounding=grounding, latency_ms=latency_ms, ip_hash=hash_ip(ip),
             trace=trace)
    except Exception:  # never lose an answer because the log write failed
        log.exception("could not log an AI query")
    log.info("ai query session=%s intent=%s model=%s calls=%d tools=%d verified=%s failure=%s %d ms", session_key,
             result.intent, result.model, result.model_calls, len(tool_calls), grounding and grounding["verified"],
             result.failure, latency_ms)

    if result.failure == "quota":
        raise ApiError(429, "ai_quota", QUOTA_MESSAGE)
    if result.failure == "busy":
        raise ApiError(429, "ai_busy", result.message, headers={"Retry-After": "60"})
    if result.failure == "unavailable":
        raise ApiError(503, "ai_unavailable", result.message)
    return _response(result.answer, result.message, tool_calls, intent=result.intent, grounding=grounding,
                     usage={**result.usage, "model_calls": result.model_calls}, model=result.model,
                     fallback_used=result.fallback_used, persona=persona, trace=trace, latency_ms=latency_ms)
