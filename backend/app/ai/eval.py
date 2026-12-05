"""Golden-question eval against the real Gemini free tier (spec §11.9). Uses quota: run small batches.

    python -m app.ai.eval --model gemini-3.5-flash-lite --questions q101:q110   (needs DATABASE_URL and GEMINI_API_KEY)
    python -m app.ai.eval --model gemini-3.5-flash-lite --set event --limit 15
    python -m app.ai.eval --list [--set core,general,event] [--status conflict]

The questions are in evals/golden/baku-2026.json (see evals/README.md). Each runs the real loop and tools on the
local database (the full MVP race), on one model, with no fallback. A question with a cutoff lap is asked as in Live
mode: the context and the tools are cut at that lap, and an answer that names the result fails. Results are appended
to the --out file as JSON lines; a daily-quota 429 stops the batch. A question the model couldn't take (overloaded,
503) is recorded as skipped, not failed; two in a row stop the batch."""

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
from app.ai.context import build_context, context_block, cut_ai_context
from app.ai.golden import RACE_LAPS, SESSION, select, score, summary
from app.ai.llm_client import GeminiClient
from app.ai.prompts import system_prompt
from app.ai.quota import mark_exhausted, record_call
from app.ai.tools import ToolEnv, declarations, execute

DEFAULT_OUT = Path(__file__).resolve().parents[3] / "evals" / "results" / "results.jsonl"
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


def _split(value: str | None) -> set[str] | None:
    return {v.strip() for v in value.split(",") if v.strip()} if value else None


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--model")
    parser.add_argument("--questions", help="ids and ranges: q001,q101:q120,core-05; plain numbers are core (1-6)")
    parser.add_argument("--set", help="core, general or event (comma-separated)")
    parser.add_argument("--status", help="only these statuses, e.g. conflict (default: all but conflict and dropped)")
    parser.add_argument("--limit", type=int, help="at most this many questions (the free tier allows few a day)")
    parser.add_argument("--thinking", default=os.environ.get("GEMINI_THINKING_LEVEL", "low"))
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--list", action="store_true", help="print the questions and checks; no model calls")
    args = parser.parse_args(argv)
    try:
        questions = select(args.questions, _split(args.set), _split(args.status))
    except ValueError as error:
        parser.error(str(error))
    if args.limit:
        questions = questions[:args.limit]
    if args.list:
        for g in questions:
            at = f" @lap {g.cutoff_lap}" if g.cutoff_lap else ""
            print(f"{g.qid:8} [{g.set}/{g.status}/{g.persona}{at}] {g.question}\n"
                  f"         tools: {[sorted(t) for t in g.tools]}  facts: {list(g.facts)}")
        print(f"{len(questions)} question(s)")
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
        views = {None: ai}  # Live mode: the context as of each cutoff lap, built once per lap
        args.out.parent.mkdir(parents=True, exist_ok=True)
        for i, g in enumerate(questions):
            if i:
                time.sleep(PAUSE_S)
            live = g.cutoff_lap if g.cutoff_lap is not None and g.cutoff_lap < RACE_LAPS else None
            if live not in views:
                views[live] = cut_ai_context(ai, live)
            view = views[live]
            env = ToolEnv(pool, view, live)
            loop = AgentLoop(client, EvalQuota(pool, args.model), lambda name, a, env=env: execute(name, a, env),
                             declarations=declarations(), thinking_level=args.thinking, grounding_retry=True,
                             system_prompt=system_prompt(g.persona))
            started = time.perf_counter()
            context = context_block(view, list(g.drivers), at_lap=live, cutoff_lap=live)
            result = loop.run(g.question, context, list(g.history))
            base = {"date": datetime.now(UTC).isoformat(timespec="seconds"), "model": args.model, "qid": g.qid,
                    "set": g.set, "status": g.status, "cutoff_lap": live, "persona": g.persona,
                    "question": g.question}
            if result.failure == "unavailable":
                unavailable_in_a_row += 1
                with args.out.open("a", encoding="utf-8") as f:
                    f.write(json.dumps({**base, "skipped": True, "message": result.message}, ensure_ascii=False) + "\n")
                print(f"{g.qid:8} SKIP {result.message}", flush=True)
                if unavailable_in_a_row >= 2:
                    print("The model is unavailable; stopping the batch. Try again later.")
                    break
                continue
            unavailable_in_a_row = 0
            tools = [o.name for o in result.tool_calls]
            s = score(g, result.answer, tools, bool(result.grounding and result.grounding.verified))
            row = {**base, "thinking": args.thinking, "passed": s.passed, "checks": s.checks, "tools": tools,
                   "tool_errors": [o.name for o in result.tool_calls if o.is_error],
                   "model_calls": result.model_calls, "usage": result.usage,
                   "latency_s": round(time.perf_counter() - started, 1),
                   "unverified": result.grounding.unverified_numbers if result.grounding else None,
                   "message": result.message, "answer": result.answer}
            rows.append(row)
            with args.out.open("a", encoding="utf-8") as f:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
            failed = [k for k, v in s.checks.items() if not v]
            print(f"{g.qid:8} {'PASS' if s.passed else 'FAIL'} calls={result.model_calls} tools={tools} "
                  f"{'failed=' + str(failed) if failed else ''} {result.message or ''}", flush=True)
            if result.message == QUOTA_MESSAGE:
                print("Daily quota reached for this model; stopping the batch.")
                break
    print(json.dumps({"model": args.model, **summary(rows)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
