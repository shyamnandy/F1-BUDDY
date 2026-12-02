"""Golden-question eval against the real Gemini free tier (spec §11.9). Uses quota: run small batches.

    python -m app.ai.eval --model gemini-3.8-flash --questions 1-6     (needs DATABASE_URL and GEMINI_API_KEY)
    python -m app.ai.eval --list

Each question runs the real loop and tools on the local database (the full MVP race), on one model, with no
fallback. Results are appended to the --out file as JSON lines; a daily-quota 429 stops the batch. A question
the model couldn't take (overloaded, 503) is recorded as skipped, not failed; two in a row stop the batch."""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from datetime import UTC, datetime
from pathlib import Path

from psycopg_pool import ConnectionPool

from app.ai.agent_loop import QUOTA_MESSAGE, AgentLoop
from app.ai.context import build_context, context_block
from app.ai.golden import SESSION, score, select, summary
from app.ai.llm_client import GeminiClient
from app.ai.prompts import system_prompt
from app.ai.quota import mark_exhausted, record_call
from app.ai.tools import ToolEnv, declarations, execute

DEFAULT_OUT = Path(__file__).resolve().parents[3] / "docs" / "ai-eval" / "results.jsonl"
PAUSE_S = 13.0  # free tier: about 5 requests a minute on the Flash models


class EvalQuota:
    """One model, no fallback; usage still recorded in ai_usage so the app's daily caps see it."""

    def __init__(self, pool: ConnectionPool, model: str) -> None:
        self.pool, self.model = pool, model

    def choose(self, exclude=None):
        return None if exclude == self.model else (self.model, False)

    def record(self, model, usage):
        with self.pool.connection() as conn:
            record_call(conn, model, usage)

    def overloaded(self, model):
        pass

    def exhausted(self, model):
        with self.pool.connection() as conn:
            mark_exhausted(conn, model)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--model")
    parser.add_argument("--questions", help="for example 1-6 or 2,5,9")
    parser.add_argument("--thinking", default=os.environ.get("GEMINI_THINKING_LEVEL", "low"))
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--list", action="store_true", help="print the questions and checks; no model calls")
    args = parser.parse_args(argv)
    questions = select(args.questions)
    if args.list:
        for g in questions:
            print(f"{g.qid:2}. [{g.persona}] {g.question}\n"
                  f"    tools: {[sorted(t) for t in g.tools]}  facts: {list(g.facts)}")
        return 0
    key, url = os.environ.get("GEMINI_API_KEY", "").strip(), os.environ.get("DATABASE_URL")
    if not (key and url and args.model):
        print("Needs --model, DATABASE_URL and GEMINI_API_KEY.", file=sys.stderr)
        return 2
    client = GeminiClient.from_env(key)
    rows, unavailable_in_a_row = [], 0
    with ConnectionPool(url, min_size=1, max_size=3, open=True) as pool:
        with pool.connection() as conn:
            ai = build_context(conn, SESSION)
        if ai is None:
            print(f"Session {SESSION} is not in the database.", file=sys.stderr)
            return 2
        env = ToolEnv(pool, ai)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        for i, g in enumerate(questions):
            if i:
                time.sleep(PAUSE_S)
            loop = AgentLoop(client, EvalQuota(pool, args.model), lambda name, a: execute(name, a, env),
                             declarations=declarations(), thinking_level=args.thinking, grounding_retry=True,
                             system_prompt=system_prompt(g.persona))
            started = time.perf_counter()
            result = loop.run(g.question, context_block(ai, list(g.drivers)), list(g.history))
            if result.failure == "unavailable":
                unavailable_in_a_row += 1
                skip = {"date": datetime.now(UTC).isoformat(timespec="seconds"), "model": args.model, "qid": g.qid,
                        "persona": g.persona, "question": g.question, "skipped": True, "message": result.message}
                with args.out.open("a", encoding="utf-8") as f:
                    f.write(json.dumps(skip, ensure_ascii=False) + "\n")
                print(f"Q{g.qid:2} SKIP {result.message}", flush=True)
                if unavailable_in_a_row >= 2:
                    print("The model is unavailable; stopping the batch. Try again later.")
                    break
                continue
            unavailable_in_a_row = 0
            tools = [o.name for o in result.tool_calls]
            s = score(g, result.answer, tools, bool(result.grounding and result.grounding.verified))
            row = {"date": datetime.now(UTC).isoformat(timespec="seconds"), "model": args.model,
                   "thinking": args.thinking, "qid": g.qid, "persona": g.persona, "question": g.question,
                   "passed": s.passed,
                   "checks": s.checks, "tools": tools, "tool_errors": [o.name for o in result.tool_calls if o.is_error],
                   "model_calls": result.model_calls, "usage": result.usage,
                   "latency_s": round(time.perf_counter() - started, 1),
                   "unverified": result.grounding.unverified_numbers if result.grounding else None,
                   "message": result.message, "answer": result.answer}
            rows.append(row)
            with args.out.open("a", encoding="utf-8") as f:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
            failed = [k for k, v in s.checks.items() if not v]
            print(f"Q{g.qid:2} {'PASS' if s.passed else 'FAIL'} calls={result.model_calls} tools={tools} "
                  f"{'failed=' + str(failed) if failed else ''} {result.message or ''}", flush=True)
            if result.message == QUOTA_MESSAGE:
                print("Daily quota reached for this model; stopping the batch.")
                break
    print(json.dumps({"model": args.model, **summary(rows)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
