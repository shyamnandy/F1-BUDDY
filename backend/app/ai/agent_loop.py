"""The manual function-calling loop (spec §11.2). The SDK's automatic function calling is never used: the backend
validates arguments, runs the tools, keeps the evidence and enforces the limits itself.

Per question: at most 4 model calls (aim: tools, then the answer). Quota errors are never retried in a loop: a
per-minute 429 waits once (if the wait is short); a daily 429 marks the model used up for the Pacific day and
starts the question again on the fallback (thought signatures belong to one model, so the history restarts);
if the fallback is used up too, the user gets the quota message. An overloaded model (503) hands the question
to the other model once, without counting as used up. Unverified numbers get one regeneration."""

from __future__ import annotations

import json
import logging
import time
from collections.abc import Callable, Sequence
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from typing import Any, Protocol

from app.ai.grounding import Grounding, check
from app.ai.llm_client import ModelClient, ModelUnavailable, QuotaExceeded
from app.ai.prompts import first_message, regrounding_message
from app.ai.prompts import system_prompt as persona_prompt
from app.ai.tools.base import ToolOutcome

log = logging.getLogger(__name__)

MAX_CALLS = 4
MAX_MINUTE_WAIT_S = 20.0
QUOTA_MESSAGE = "AI quota reached for today; it resets at midnight Pacific time (about 12:30–1:30 PM IST)."
BUSY_MESSAGE = "The AI model is busy right now (per-minute limit). Try again in a minute."
INTENTS = (("compare_drivers", "driver_comparison"), ("analyze_lap", "lap_analysis"),
           ("analyze_speed", "telemetry_analysis"), ("analyze_braking", "telemetry_analysis"),
           ("analyze_throttle", "telemetry_analysis"), ("analyze_rpm", "telemetry_analysis"),
           ("get_anomalies", "anomalies"), ("analyze_race_event", "race_event"), ("get_race_result", "result"),
           ("get_running_order", "running_order"), ("get_race_control", "race_control"),
           ("get_lap_times", "lap_times"),
           ("get_circuit_profile", "circuit"), ("get_sector_benchmark", "sectors"),
           ("lookup_knowledge", "knowledge"))


class QuotaStore(Protocol):
    def choose(self, exclude: str | None = None) -> tuple[str, bool] | None: ...
    def record(self, model: str, usage: dict[str, int]) -> None: ...
    def exhausted(self, model: str) -> None: ...
    def overloaded(self, model: str) -> None: ...


@dataclass
class LoopResult:
    answer: str | None
    message: str | None  # shown instead of an answer when there is none
    failure: str | None = None  # quota, busy, unavailable or no_answer (when there is no answer)
    tool_calls: list[ToolOutcome] = field(default_factory=list)
    model: str | None = None
    fallback_used: bool = False
    model_calls: int = 0
    usage: dict[str, int] = field(default_factory=lambda: {"input_tokens": 0, "output_tokens": 0})
    grounding: Grounding | None = None
    intent: str = "general"
    timeline: list[dict[str, Any]] = field(default_factory=list)  # the pipeline steps, in the order they finished


def intent_of(names: list[str]) -> str:
    chosen = set(names)
    return next((intent for name, intent in INTENTS if name in chosen), "general")


def _problem_message(problem: str) -> str:
    if problem.startswith("blocked"):
        return "The model declined to answer this question. Try rephrasing it."
    return "The model returned no usable answer. Try rephrasing the question."


class AgentLoop:
    def __init__(self, client: ModelClient, quota: QuotaStore, run_tool: Callable[[str, dict[str, Any]], ToolOutcome],
                 *, declarations: list[dict[str, Any]], thinking_level: str = "low", grounding_retry: bool = True,
                 max_calls: int = MAX_CALLS, sleep: Callable[[float], None] = time.sleep,
                 system_prompt: str = persona_prompt("engineer"),
                 on_event: Callable[[dict[str, Any]], None] | None = None,
                 clock: Callable[[], float] = time.perf_counter) -> None:
        self.client, self.quota, self.run_tool, self.declarations = client, quota, run_tool, declarations
        self.system_prompt = system_prompt
        self.thinking_level, self.grounding_retry, self.max_calls, self.sleep = (thinking_level, grounding_retry,
                                                                                  max_calls, sleep)
        self.on_event, self.clock = on_event, clock
        self._t0, self._timeline = 0.0, []  # set per run; an AgentLoop serves one question

    def _begin(self, step: str, **detail: Any) -> float:
        """Announce a step to the live listener (a broken listener never breaks the answer); return its start."""
        if self.on_event is not None:
            try:
                self.on_event({"step": step, **detail})
            except Exception:
                log.exception("an AI step listener failed")
        return self.clock()

    def _instant(self, step: str, **detail: Any) -> None:
        """A step that takes no time (a decision): announced and recorded with ms 0, never a clock reading."""
        started = self._begin(step, **detail)
        self._timeline.append({"step": step, "at_ms": round((started - self._t0) * 1000), "ms": 0, "detail": detail})

    def _end(self, step: str, started: float, **detail: Any) -> None:
        self._timeline.append({"step": step, "at_ms": round((started - self._t0) * 1000),
                               "ms": round((self.clock() - started) * 1000), "detail": detail})

    def _switch(self, source: str, target: str, reason: str) -> None:
        detail = {"from": source, "to": target, "reason": reason}
        self._instant("switch", **detail)

    def _run_tools(self, calls: list[dict[str, Any]]) -> list[ToolOutcome]:
        if len(calls) == 1:
            return [self.run_tool(calls[0]["name"], calls[0]["arguments"])]
        with ThreadPoolExecutor(max_workers=min(4, len(calls))) as pool:
            return list(pool.map(lambda c: self.run_tool(c["name"], c["arguments"]), calls))  # keeps call order

    def run(self, question: str, context: str, history: Sequence[tuple[str, str]] = (), *,
            t0: float | None = None) -> LoopResult:
        """t0 is the clock origin of the timeline's at_ms: the caller's request start, or the start of this run."""
        result = LoopResult(answer=None, message=None)
        self._t0 = self.clock() if t0 is None else t0
        result.timeline = self._timeline = []
        choice = self.quota.choose()
        if choice is None:
            result.message, result.failure = QUOTA_MESSAGE, "quota"
            return result
        result.model, result.fallback_used = choice
        start = first_message(context, question, history)
        steps: list[dict[str, Any]] = [start]
        waited = switched = regrounded = after_tools = False
        attempts = 0
        while True:
            if result.model_calls >= self.max_calls:
                result.message = "The question needed more steps than allowed. Try a narrower question."
                result.failure = "no_answer"
                return result
            attempts += 1
            info = {"call": attempts, "model": result.model, "after_tools": after_tools}
            began = self._begin("model", **info)
            try:
                turn = self.client.create(model=result.model, system=self.system_prompt, history=steps,
                                          tools=self.declarations, thinking_level=self.thinking_level)
            except QuotaExceeded as exc:
                if exc.kind == "minute":
                    self._end("model", began, **info, outcome="minute_limit")
                    if not waited and (exc.retry_after_s or 0) <= MAX_MINUTE_WAIT_S:
                        waited = True
                        seconds = exc.retry_after_s or 5.0
                        pause = self._begin("wait", seconds=seconds)
                        self.sleep(seconds)
                        self._end("wait", pause, seconds=seconds)
                        continue
                    result.message, result.failure = BUSY_MESSAGE, "busy"
                    return result
                self._end("model", began, **info, outcome="quota")
                self.quota.exhausted(result.model)  # daily, or no free quota for this model at all
                nxt = None if switched else self.quota.choose()
                if nxt is None or nxt[0] == result.model:
                    result.message, result.failure = QUOTA_MESSAGE, "quota"
                    return result
                self._switch(result.model, nxt[0], "quota")
                result.model, result.fallback_used = nxt
                switched, after_tools = True, False
                steps, result.tool_calls, regrounded = [start], [], False
                continue
            except ModelUnavailable as exc:
                self._end("model", began, **info, outcome="unavailable")
                if exc.overloaded:
                    self.quota.overloaded(result.model)
                if exc.overloaded and not switched:
                    other = self.quota.choose(exclude=result.model)
                    if other is not None:
                        self._switch(result.model, other[0], "overloaded")
                        result.model, result.fallback_used = other
                        switched, after_tools = True, False
                        steps, result.tool_calls, regrounded = [start], [], False
                        continue
                result.message = f"The AI model is unavailable right now ({exc}). Try again later."
                result.failure = "unavailable"
                return result

            result.model_calls += 1
            self.quota.record(result.model, turn.usage)
            result.usage["input_tokens"] += turn.usage.get("input_tokens", 0)
            result.usage["output_tokens"] += turn.usage.get("output_tokens", 0)
            returned = {"input_tokens": turn.usage.get("input_tokens", 0),
                        "output_tokens": turn.usage.get("output_tokens", 0)}
            if turn.problem and not turn.function_calls:
                self._end("model", began, **info, outcome="problem", **returned)
                result.message, result.failure = _problem_message(turn.problem), "no_answer"
                return result
            steps.extend(turn.steps)  # unchanged: never merged, split or rebuilt

            if turn.function_calls:
                self._end("model", began, **info, outcome="tools", **returned)
                names = [c["name"] for c in turn.function_calls]
                ran = self._begin("tools", tools=names)
                outcomes = self._run_tools(turn.function_calls)
                self._end("tools", ran, tools=names, errors=sum(o.is_error for o in outcomes))
                after_tools = True
                result.tool_calls.extend(outcomes)
                for call, outcome in zip(turn.function_calls, outcomes):
                    steps.append({"type": "function_result", "name": call["name"], "call_id": call["id"],
                                    "result": [{"type": "text", "text": json.dumps(outcome.result)}],
                                    "is_error": outcome.is_error})
                result.intent = intent_of([o.name for o in result.tool_calls])
                continue

            self._end("model", began, **info, outcome="answer", **returned)
            checking = self._begin("grounding")
            # Knowledge metadata (last_reviewed, season) must not supply numbers: only its text is evidence.
            pool = [{"text": o.result.get("text", "")} if o.name == "lookup_knowledge" else o.result
                    for o in result.tool_calls]
            grounding = check(turn.text, pool, context)
            self._end("grounding", checking, checked=grounding.checked, unverified=grounding.unverified_numbers)
            if (not grounding.verified and self.grounding_retry and not regrounded
                    and result.model_calls < self.max_calls):
                regrounded = True
                self._instant("regenerate", unverified=grounding.unverified_numbers)
                steps.append(regrounding_message(grounding.unverified_numbers))
                continue
            result.answer, result.grounding = turn.text, grounding
            result.intent = intent_of([o.name for o in result.tool_calls])
            return result
