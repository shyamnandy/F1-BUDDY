"""Example questions per persona, with a saved, verified answer each (spec §11, Phase 8 slice 1).

The assistant panel shows these so a visitor sees an answer without spending the tiny free quota. The questions don't
name drivers, so they fit any race. Each answer is generated once on the cheap fallback model and read back from
ai_query_log:

    python -m app.ai.examples --session 11377 [--persona fan|engineer] [--model gemini-3.5-flash-lite]
                                                   (needs DATABASE_URL and GEMINI_API_KEY; uses quota)"""

from __future__ import annotations

import argparse
import os
import sys
import time
from dataclasses import dataclass
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.ai.eval import PAUSE_S
from app.ai.llm_client import GeminiClient
from app.ai.prompts import ANSWER_VERSION
from app.ai.service import AiSettings, _evidence_and_limitations, answer_question, ip_hasher, normalise
from app.auth.limiter import RateLimiter
from app.utils.errors import ApiError


@dataclass(frozen=True)
class Example:
    segment: str
    question: str


EXAMPLES: dict[str, tuple[Example, ...]] = {
    "fan": (
        Example("Result and podium", "Who won the race, and by how much?"),
        Example("The race story", "What were the key moments of this race?"),
        Example("Battles and rivalries", "Which teammates finished closest to each other?"),
        Example("Tyres and strategy", "How did the pit stops and tyre choices shape the result?"),
        Example("Highlights", "Who set the fastest lap, and when?"),
        Example("Explain it simply", "What does a Safety Car do, and when did it come out in this race?"),
    ),
    "engineer": (
        Example("Pace and degradation", "How did the winner's lap times develop over each stint?"),
        Example("Time-loss breakdown", "Where did the runner-up lose time to the winner on their fastest clean laps?"),
        Example("Corners and braking",
                "Compare the braking points of the top two finishers on their fastest clean laps."),
        Example("Straight-line behaviour", "Compare the top speeds of the top two finishers."),
        Example("Consistency and anomalies",
                "Which drivers showed the strongest anomalies, and in what race situations?"),
        Example("Race events and strategy outcomes", "How did the Safety Car periods change the leaders' pace?"),
        Example("Data trust", "What can't this race's data tell us, and why?"),
    ),
}


def _brief(call: dict[str, Any]) -> dict[str, Any]:
    """A logged tool call without its (large) result: what it asked for, what data it used, why it failed."""
    result = call["result"]
    return {"name": call["name"], "arguments": call["arguments"], "duration_ms": call["duration_ms"],
            "is_error": call["is_error"], "data_used": result.get("data_used", {}),
            "error": result.get("message") if call["is_error"] else None}


def saved_examples(conn: psycopg.Connection, session_key: int, persona: str) -> list[dict[str, Any]]:
    """Each example with its latest verified answer for the current prompt version, or None. No age limit: a saved
    answer stays valid until the prompt changes. Only plain asks count (no drivers, laps, page or lap context)."""
    cur = conn.cursor(row_factory=dict_row)
    items = []
    for example in EXAMPLES[persona]:
        row = cur.execute(
            "SELECT created_at, answer_markdown, model, tool_calls, grounding, input_tokens, output_tokens, "
            "fallback_used, trace FROM ai_query_log "
            "WHERE session_key = %s AND persona = %s AND question_normalized = %s AND drivers = '{}'::smallint[] "
            "AND answer_markdown IS NOT NULL AND (grounding->>'verified')::boolean AND answer_version = %s "
            "ORDER BY created_at DESC LIMIT 1", (session_key, persona, normalise(example.question), ANSWER_VERSION),
        ).fetchone()
        saved = None
        if row is not None:
            saved = {"answer_markdown": row["answer_markdown"], "answered_at": row["created_at"], "model": row["model"],
                     "limitations": _evidence_and_limitations(row["tool_calls"])[1],
                     "tool_calls": [_brief(call) for call in row["tool_calls"]], "grounding": row["grounding"],
                     "usage": {"input_tokens": row["input_tokens"] or 0, "output_tokens": row["output_tokens"] or 0},
                     "fallback_used": row["fallback_used"], "trace": row["trace"]}
        items.append({"segment": example.segment, "question": example.question, "saved": saved})
    return items


def generate(pool: ConnectionPool, client: GeminiClient, session_key: int, personas: list[str], model: str) -> None:
    cap = AiSettings.from_env().fallback_cap
    settings = AiSettings(primary=model, fallback=model, primary_cap=cap, fallback_cap=cap,
                          thinking_level=os.environ.get("GEMINI_THINKING_LEVEL", "low"),
                          grounding_retry=os.environ.get("AI_GROUNDING_RETRY", "true").strip().lower()
                          in ("1", "true", "yes"), per_ip_hourly=1000)
    limiter, hash_ip = RateLimiter(limit=1000, window_s=3600), ip_hasher(os.environ.get("JWT_SECRET"))
    unavailable_in_a_row, asked = 0, False
    for persona in personas:
        with pool.connection() as conn:
            items = saved_examples(conn, session_key, persona)
        for item in items:
            if item["saved"] is not None:
                continue
            if asked:
                time.sleep(PAUSE_S)
            asked = True
            try:
                answer = answer_question(pool, settings, client, limiter, hash_ip, session_key=session_key,
                                         question=item["question"], drivers=[], laps=[], ip="examples",
                                         persona=persona)
            except ApiError as exc:
                print(f"[{persona}] skipped ({exc.message}): {item['question']}", flush=True)
                if exc.code == "ai_quota":
                    print("Daily quota reached for this model; stopping.")
                    return
                unavailable_in_a_row = unavailable_in_a_row + 1 if exc.code == "ai_unavailable" else 0
                if unavailable_in_a_row >= 2:
                    print("The model is unavailable; stopping. Try again later.")
                    return
                continue
            unavailable_in_a_row = 0
            verified = answer["answer_markdown"] is not None and answer["grounding"]["verified"]
            print(f"[{persona}] {'saved' if verified else 'not verified'}: {item['question']}", flush=True)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--session", type=int, required=True)
    parser.add_argument("--persona", choices=sorted(EXAMPLES), help="default: both")
    parser.add_argument("--model", default=os.environ.get("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite"))
    args = parser.parse_args(argv)
    key, url = os.environ.get("GEMINI_API_KEY", "").strip(), os.environ.get("DATABASE_URL")
    if not (key and url):
        print("Needs DATABASE_URL and GEMINI_API_KEY.", file=sys.stderr)
        return 2
    with ConnectionPool(url, min_size=1, max_size=3, open=True) as pool:
        generate(pool, GeminiClient.from_env(key), args.session, [args.persona] if args.persona else sorted(EXAMPLES),
                 args.model)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
