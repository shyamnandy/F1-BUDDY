"""Per-model daily request caps (spec §11.8), counted per Pacific day, because Google's daily quotas reset at
midnight Pacific time."""

from datetime import UTC, date, datetime, timedelta

import pytest

from app.ai.quota import Caps, choose_model, mark_exhausted, pacific_day, record_call
from app.ai.service import DbQuota, OverloadMemory

pytestmark = pytest.mark.integration

CAPS = Caps(primary="gemini-3.8-flash", fallback="gemini-3.5-flash-lite", primary_cap=16, fallback_cap=400)
NOW = datetime(2026, 11, 30, 20, 0, tzinfo=UTC)  # 12:00 in California


def test_the_quota_day_is_the_pacific_date():
    assert pacific_day(datetime(2026, 11, 30, 7, 59, tzinfo=UTC)) == date(2026, 11, 29)  # 23:59 PST
    assert pacific_day(datetime(2026, 11, 30, 8, 0, tzinfo=UTC)) == date(2026, 11, 30)  # midnight PST
    assert pacific_day(datetime(2026, 7, 1, 7, 0, tzinfo=UTC)) == date(2026, 7, 1)  # midnight PDT


def test_calls_and_tokens_are_counted_per_model_and_day(pool):
    with pool.connection() as conn:
        record_call(conn, "gemini-3.8-flash", {"input_tokens": 900, "output_tokens": 70}, NOW)
        record_call(conn, "gemini-3.8-flash", {"input_tokens": 1100, "output_tokens": 130}, NOW)
        record_call(conn, "gemini-3.5-flash-lite", {"input_tokens": 50, "output_tokens": 5}, NOW)
        rows = conn.execute("SELECT model, requests, input_tokens, output_tokens FROM ai_usage WHERE day = %s "
                            "ORDER BY model", (date(2026, 11, 30),)).fetchall()
    assert rows == [("gemini-3.5-flash-lite", 1, 50, 5), ("gemini-3.8-flash", 2, 2000, 200)]


def test_the_primary_is_used_until_a_question_would_pass_its_cap(pool):
    with pool.connection() as conn:
        assert choose_model(conn, CAPS, NOW) == ("gemini-3.8-flash", False)
        for _ in range(14):
            record_call(conn, CAPS.primary, {}, NOW)
        assert choose_model(conn, CAPS, NOW) == ("gemini-3.8-flash", False)  # 14 + 2 = 16
        record_call(conn, CAPS.primary, {}, NOW)
        assert choose_model(conn, CAPS, NOW) == ("gemini-3.5-flash-lite", True)  # 15 + 2 > 16


def test_another_model_can_be_asked_for_when_one_is_overloaded(pool):
    with pool.connection() as conn:
        assert choose_model(conn, CAPS, NOW, exclude=CAPS.primary) == ("gemini-3.5-flash-lite", True)
        assert choose_model(conn, CAPS, NOW, exclude=CAPS.fallback) == ("gemini-3.8-flash", False)


def test_nothing_is_chosen_when_both_caps_are_reached(pool):
    with pool.connection() as conn:
        conn.execute("INSERT INTO ai_usage (day, model, requests) VALUES (%s, %s, 16), (%s, %s, 399)",
                     (date(2026, 11, 30), CAPS.primary, date(2026, 11, 30), CAPS.fallback))
        assert choose_model(conn, CAPS, NOW) is None


def test_a_daily_429_switches_to_the_fallback_until_the_pacific_reset(pool):
    with pool.connection() as conn:
        mark_exhausted(conn, CAPS.primary, NOW)
        assert choose_model(conn, CAPS, NOW) == ("gemini-3.5-flash-lite", True)
        tomorrow = NOW + timedelta(hours=12)  # 2026-12-01 00:00 Pacific
        assert choose_model(conn, CAPS, tomorrow) == ("gemini-3.8-flash", False)
        mark_exhausted(conn, CAPS.fallback, NOW)
        mark_exhausted(conn, CAPS.primary, NOW)  # twice is harmless
        assert choose_model(conn, CAPS, NOW) is None


class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def test_after_an_overload_questions_go_straight_to_the_other_model_for_five_minutes(pool):
    clock = Clock()
    memory = OverloadMemory(cooldown_s=300, clock=clock)
    quota = DbQuota(pool, CAPS, memory)
    assert quota.choose() == ("gemini-3.8-flash", False)
    quota.overloaded("gemini-3.8-flash")
    assert quota.choose() == ("gemini-3.5-flash-lite", True)  # no 30 s wait on the busy model
    clock.now += 301
    assert quota.choose() == ("gemini-3.8-flash", False)  # tried again after the cool-down


def test_if_both_models_were_overloaded_the_primary_is_tried_rather_than_nothing(pool):
    memory = OverloadMemory(cooldown_s=300, clock=Clock())
    quota = DbQuota(pool, CAPS, memory)
    quota.overloaded("gemini-3.8-flash")
    quota.overloaded("gemini-3.5-flash-lite")
    assert quota.choose() == ("gemini-3.8-flash", False)

