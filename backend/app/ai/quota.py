"""Per-model daily request caps (spec §11.8) in ai_usage, per Pacific day: Google's daily quotas reset at midnight
Pacific time. The primary model is used while a question (about 2 calls) still fits under its cap and it hasn't
returned a daily-quota 429 today; then the fallback; then nothing ("AI quota reached for today")."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

import psycopg

PACIFIC = ZoneInfo("America/Los_Angeles")
CALLS_PER_QUESTION = 2  # tools, then the answer


@dataclass(frozen=True)
class Caps:
    primary: str
    fallback: str
    primary_cap: int
    fallback_cap: int


def pacific_day(now: datetime | None = None) -> date:
    return (now or datetime.now(UTC)).astimezone(PACIFIC).date()


def _state(conn: psycopg.Connection, model: str, day: date) -> tuple[int, bool]:
    row = conn.execute("SELECT requests, exhausted_at IS NOT NULL FROM ai_usage WHERE day = %s AND model = %s",
                       (day, model)).fetchone()
    return (row[0], row[1]) if row else (0, False)


def choose_model(conn: psycopg.Connection, caps: Caps, now: datetime | None = None,
                 exclude: str | set[str] | None = None) -> tuple[str, bool] | None:
    """(model, is_fallback), or None when both are used up for today. exclude: models to skip (overloaded)."""
    day = pacific_day(now)
    skip = {exclude} if isinstance(exclude, str) else set(exclude or ())
    for model, cap, is_fallback in ((caps.primary, caps.primary_cap, False), (caps.fallback, caps.fallback_cap, True)):
        if model in skip:
            continue
        requests, exhausted = _state(conn, model, day)
        if not exhausted and requests + CALLS_PER_QUESTION <= cap:
            return model, is_fallback
    return None


def record_call(conn: psycopg.Connection, model: str, usage: dict, now: datetime | None = None) -> None:
    conn.execute("INSERT INTO ai_usage (day, model, requests, input_tokens, output_tokens) VALUES (%s, %s, 1, %s, %s) "
                 "ON CONFLICT (day, model) DO UPDATE SET requests = ai_usage.requests + 1, "
                 "input_tokens = ai_usage.input_tokens + EXCLUDED.input_tokens, "
                 "output_tokens = ai_usage.output_tokens + EXCLUDED.output_tokens",
                 (pacific_day(now), model, usage.get("input_tokens") or 0, usage.get("output_tokens") or 0))


def mark_exhausted(conn: psycopg.Connection, model: str, now: datetime | None = None) -> None:
    conn.execute("INSERT INTO ai_usage (day, model, exhausted_at) VALUES (%s, %s, now()) "
                 "ON CONFLICT (day, model) DO UPDATE SET exhausted_at = coalesce(ai_usage.exhausted_at, now())",
                 (pacific_day(now), model))
