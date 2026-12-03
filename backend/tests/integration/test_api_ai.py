"""POST /api/ai/query (spec §11.6, §11.8) on the recorded MVP session, with a scripted model instead of Gemini."""

import json
import re
from datetime import datetime

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.ai.agent_loop import QUOTA_MESSAGE
from app.ai.llm_client import ModelUnavailable, parse_turn
from app.ai.quota import pacific_day
from app.ai.service import AiSettings
from app.auth.limiter import RateLimiter
from app.main import create_app

pytestmark = pytest.mark.integration

THOUGHT = {"type": "thought", "signature": "c2ln", "summary": None}
SETTINGS = AiSettings(primary="gemini-3.8-flash", fallback="gemini-3.5-flash-lite", primary_cap=16, fallback_cap=400,
                      thinking_level="low", grounding_retry=False, per_ip_hourly=3)


def calls(*items):
    steps = [dict(THOUGHT)] + [{"type": "function_call", "id": f"c{i}", "name": n, "arguments": a}
                               for i, (n, a) in enumerate(items, start=1)]
    return parse_turn(steps, "requires_action", {"total_input_tokens": 700, "total_output_tokens": 20})


def answer(text):
    return parse_turn([dict(THOUGHT), {"type": "model_output", "content": [{"type": "text", "text": text}]}],
                      "completed", {"total_input_tokens": 1200, "total_output_tokens": 80})


class Model:
    def __init__(self):
        self.script, self.requests = [], 0

    def create(self, **kwargs):
        self.requests += 1
        self.last = kwargs
        if not self.script:
            raise ModelUnavailable("nothing scripted")
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


@pytest.fixture(scope="module")
def app_and_model(recorded_race_db):
    model = Model()
    with TestClient(create_app(recorded_race_db, ai_settings=SETTINGS, ai_client=model)) as client:
        yield client, model, recorded_race_db


@pytest.fixture
def api(app_and_model):
    client, model, db = app_and_model
    client.app.state.ai_ip_limiter = RateLimiter(limit=SETTINGS.per_ip_hourly, window_s=3600)  # fresh per test
    model.script.clear()
    model.requests = 0
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("DELETE FROM ai_query_log")
        conn.execute("DELETE FROM ai_usage")
    return client, model, db


def ask(client, question, **extra):
    return client.post("/api/ai/query", json={"session_key": 11377, "question": question, **extra})


BEST_LAP = [calls(("get_lap_times", {"drivers": ["VER"], "clean_only": True})),
            answer("**Observed:** VER's fastest clean lap was 1:47.290, on lap 30.")]
Q = "What was Verstappen's best clean lap?"
CHECKED = 1  # the one number in BEST_LAP's answer that grounding looks up: 1:47.290


def test_a_question_is_answered_with_its_tools_evidence_and_grounding(api):
    client, model, db = api
    model.script += BEST_LAP
    response = ask(client, "What was Verstappen's best clean lap?", drivers=[3])
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["answer_markdown"].startswith("**Observed:**") and body["message"] is None
    assert (body["intent"], body["model"], body["fallback_used"], body["cached"]) == ("lap_times", "gemini-3.8-flash",
                                                                                       False, False)
    call = body["tool_calls"][0]
    assert (call["name"], call["arguments"], call["is_error"]) == ("get_lap_times", {"drivers": ["VER"],
                                                                                     "clean_only": True}, False)
    assert call["result"]["drivers"][0]["fastest_clean"] == {"lap": 30, "time_s": 107.29}
    assert call["duration_ms"] >= 0 and body["evidence"][0]["tool"] == "get_lap_times"
    assert any("Clean laps exclude" in note for note in body["limitations"])
    assert body["grounding"] == {"verified": True, "unverified_numbers": [], "checked": CHECKED}
    assert body["usage"] == {"input_tokens": 1900, "output_tokens": 100, "model_calls": 2}
    with psycopg.connect(db) as conn:
        log = conn.execute("SELECT question_normalized, drivers, intent, model, ip_hash, input_tokens FROM ai_query_log"
                           ).fetchall()
        usage = conn.execute("SELECT model, requests FROM ai_usage WHERE day = %s", (pacific_day(),)).fetchall()
    assert log[0][:4] == ("what was verstappen's best clean lap", [3], "lap_times", "gemini-3.8-flash")
    assert log[0][4] and "testclient" not in log[0][4] and log[0][5] == 1900  # a keyed hash, never the address
    assert usage == [("gemini-3.8-flash", 2)]


def test_the_same_question_again_is_served_from_the_cache_without_quota(api):
    client, model, _ = api
    model.script += BEST_LAP
    first = ask(client, "What was Verstappen's best clean lap?", drivers=[3]).json()
    again = ask(client, "  what was VERSTAPPEN's best   clean lap ", drivers=[3])
    assert again.status_code == 200 and model.requests == 2  # no third model call
    body = again.json()
    assert body["cached"] is True and datetime.fromisoformat(body["cached_at"])
    assert body["answer_markdown"] == first["answer_markdown"] and body["tool_calls"] == first["tool_calls"]
    assert body["usage"] == {"input_tokens": 0, "output_tokens": 0, "model_calls": 0}
    # Other drivers are another key: the miss reaches the (now empty) scripted model, which fails with a 503.
    assert ask(client, "What was Verstappen's best clean lap?", drivers=[63]).status_code == 503


def test_answers_from_an_older_prompt_or_tool_version_are_not_served(api):
    client, model, db = api
    model.script += BEST_LAP
    ask(client, "What was Verstappen's best clean lap?", drivers=[3])
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("UPDATE ai_query_log SET answer_version = 'older'")
    model.script += [answer("Fresh answer.")]
    body = ask(client, "What was Verstappen's best clean lap?", drivers=[3]).json()
    assert body["cached"] is False and body["answer_markdown"] == "Fresh answer."


def test_the_persona_is_logged_and_defaults_to_fan(api):
    client, model, db = api
    model.script += BEST_LAP
    assert ask(client, Q, drivers=[3]).json()["persona"] == "fan"
    assert "**What happened**" in model.last["system"]  # the Fan prompt is what reaches the model
    with psycopg.connect(db) as conn:
        assert conn.execute("SELECT persona FROM ai_query_log").fetchone() == ("fan",)


def test_the_question_carries_the_persona_prompt_and_the_page_context(api):
    client, model, _ = api
    model.script += BEST_LAP
    ask(client, Q, drivers=[3], persona="engineer", page="compare", at_lap=30)
    assert "**Observed**" in model.last["system"]
    assert "Driver Comparison page, looking at the race at lap 30" in json.dumps(model.last["history"][0])


def test_the_cache_keeps_personas_pages_and_laps_apart(api):
    client, model, _ = api
    client.app.state.ai_ip_limiter = RateLimiter(limit=10, window_s=3600)  # four misses would pass the fixture's 3/hour
    model.script += BEST_LAP
    same = {"persona": "engineer", "page": "overview", "at_lap": 30}
    ask(client, Q, drivers=[3], **same)
    cached = ask(client, Q, drivers=[3], **same).json()
    assert cached["cached"] is True and cached["persona"] == "engineer"
    for changed in ({**same, "persona": "fan"}, {**same, "page": "driver"}, {**same, "at_lap": 31}):
        assert ask(client, Q, drivers=[3], **changed).status_code == 503  # a miss reaches the empty scripted model


def test_a_live_question_tells_the_model_the_lap_and_the_tools_hold_back_the_result(api):
    client, model, _ = api
    model.script += [calls(("get_race_result", {})),
                     answer("As of lap 9 of 51, the race is still running, so there is no winner yet.")]
    body = ask(client, "Who won?", cutoff_lap=9).json()
    first = json.dumps(model.last["history"][0])
    assert "This is lap 9 of 51 and the race is still running" in first and "Official podium" not in first
    refused = body["tool_calls"][0]
    assert refused["is_error"] and "chequered flag" in refused["result"]["message"]


def test_a_full_race_answer_is_never_served_in_live_mode(api):
    client, model, _ = api
    model.script += BEST_LAP
    ask(client, Q)
    assert ask(client, Q).json()["cached"] is True
    assert ask(client, Q, cutoff_lap=29).status_code == 503  # a miss reaches the empty scripted model


def test_a_cutoff_at_the_last_lap_is_the_full_race(api):
    client, model, _ = api
    model.script += BEST_LAP
    ask(client, Q)
    assert ask(client, Q, cutoff_lap=51).json()["cached"] is True  # the flag has fallen: same answer, same cache


def test_a_cutoff_past_the_last_lap_is_refused(api):
    client, model, _ = api
    response = ask(client, "Who's leading?", cutoff_lap=52)
    assert response.status_code == 422 and "51" in response.json()["error"]["message"]
    assert model.requests == 0


@pytest.mark.parametrize("extra", [{"persona": "boss"}, {"page": "settings"}, {"at_lap": 0}, {"cutoff_lap": 0},
                                   {"cutoff_lap": 201}])
def test_a_bad_persona_page_or_lap_is_refused(api, extra):
    assert ask(api[0], "Who won?", **extra).status_code == 422


def test_an_unverified_answer_is_flagged_and_never_cached(api):
    client, model, _ = api
    model.script += [calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER's best was 1:46.900.")]
    body = ask(client, "Best VER lap?").json()
    assert body["grounding"] == {"verified": False, "unverified_numbers": ["1:46.900"], "checked": 1}
    model.script += [answer("Ask again later.")]
    assert ask(client, "Best VER lap?").json()["cached"] is False


def test_each_address_gets_a_few_questions_an_hour(api):
    client, model, _ = api
    model.script += [answer("A."), answer("B."), answer("C.")]
    assert [ask(client, f"Question {n}?").status_code for n in range(3)] == [200, 200, 200]
    blocked = ask(client, "Question 4?")
    assert blocked.status_code == 429 and blocked.json()["error"]["code"] == "rate_limited"
    assert 0 < int(blocked.headers["Retry-After"]) <= 3600


def test_a_cached_answer_does_not_use_an_hourly_question(api):
    client, model, _ = api
    model.script += [answer("A."), answer("B."), answer("C.")]
    ask(client, "Question 0?")
    for _ in range(5):
        assert ask(client, "Question 0?").json()["cached"] is True
    assert [ask(client, f"Question {n}?").status_code for n in (1, 2)] == [200, 200]


def test_when_both_models_are_used_up_the_quota_message_is_returned(api):
    client, model, db = api
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("INSERT INTO ai_usage (day, model, requests) VALUES (%s, 'gemini-3.8-flash', 16), "
                     "(%s, 'gemini-3.5-flash-lite', 400)", (pacific_day(), pacific_day()))
    response = ask(client, "Anything?")
    assert response.status_code == 429 and response.json()["error"] == {"code": "ai_quota", "message": QUOTA_MESSAGE,
                                                                         "details": None}
    assert model.requests == 0


def test_an_unavailable_model_is_a_503(api):
    client, model, _ = api
    model.script += [ModelUnavailable("the model is overloaded right now")]
    response = ask(client, "Anything?")
    assert response.status_code == 503 and response.json()["error"]["code"] == "ai_unavailable"
    assert "overloaded" in response.json()["error"]["message"]


def test_a_blocked_answer_comes_back_as_a_message(api):
    client, model, _ = api
    model.script += [parse_turn([{"type": "model_output", "content": None, "error": {"message": "SAFETY"}}],
                                "completed", None)]
    body = ask(client, "Anything?").json()
    assert body["answer_markdown"] is None and "declined" in body["message"]


@pytest.mark.parametrize(("payload", "status"), [
    ({"session_key": 11377, "question": "x" * 501}, 422), ({"session_key": 11377, "question": "   "}, 422),
    ({"session_key": 11377}, 422), ({"session_key": 424242, "question": "Who won?"}, 404),
    ({"session_key": 11377, "question": "Who won?", "drivers": [3, 99]}, 422)])
def test_bad_questions_are_refused(api, payload, status):
    client, model, _ = api
    assert client.post("/api/ai/query", json=payload).status_code == status and model.requests == 0


def test_without_an_api_key_the_assistant_is_unavailable_but_cached_answers_still_work(api):
    client, model, db = api
    model.script += BEST_LAP
    ask(client, "What was Verstappen's best clean lap?", drivers=[3])
    with TestClient(create_app(db, ai_settings=SETTINGS, ai_client=None)) as unconfigured:
        assert ask(unconfigured, "What was Verstappen's best clean lap?", drivers=[3]).json()["cached"] is True
        response = ask(unconfigured, "Something new?")
    assert response.status_code == 503 and response.json()["error"]["code"] == "ai_not_configured"


def test_an_answer_carries_its_pipeline_trace(api):
    client, model, db = api
    model.script += BEST_LAP
    body = ask(client, Q, drivers=[3]).json()
    assert [s["step"] for s in body["trace"]["timeline"]] == ["context", "model", "tools", "model", "grounding"]
    assert body["trace"]["context"].startswith("Session 11377:") and body["trace"]["follow_ups"] == 0
    assert body["trace"]["card"] is None and body["trace"]["run_ms"] >= 0 and body["latency_ms"] >= 0
    assert body["grounding"] == {"verified": True, "unverified_numbers": [], "checked": CHECKED}
    with psycopg.connect(db) as conn:
        stored = conn.execute("SELECT trace FROM ai_query_log").fetchone()[0]
    assert stored["timeline"][0]["step"] == "context" and stored["context"] == body["trace"]["context"]


def test_the_cached_answer_returns_the_original_trace(api):
    client, model, _ = api
    model.script += BEST_LAP
    first = ask(client, Q, drivers=[3]).json()
    again = ask(client, Q, drivers=[3]).json()
    assert again["cached"] is True and again["trace"] == first["trace"] and again["latency_ms"] >= 0
    assert again["grounding"]["checked"] == CHECKED


def test_the_context_step_is_announced_to_a_listener_and_a_cache_hit_announces_nothing(api):
    client, model, _ = api
    model.script += BEST_LAP
    events = []
    from app.ai.service import answer_question
    from app.auth.limiter import RateLimiter as Limiter
    pool = client.app.state.pool
    kwargs = dict(session_key=11377, question=Q, drivers=[3], laps=[], ip="1.2.3.4", on_event=events.append)
    answer_question(pool, SETTINGS, model, Limiter(limit=9, window_s=3600), lambda ip: "h", **kwargs)
    assert [e["step"] for e in events][:2] == ["context", "model"]
    events.clear()
    answer_question(pool, SETTINGS, model, Limiter(limit=9, window_s=3600), lambda ip: "h", **kwargs)
    assert events == []


def test_a_cached_answer_logged_before_traces_still_serves(api):
    client, _, db = api
    from app.ai.prompts import ANSWER_VERSION
    from psycopg.types.json import Jsonb
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute(
            "INSERT INTO ai_query_log (session_key, drivers, question, question_normalized, intent, tool_calls, "
            "answer_markdown, grounding, model, fallback_used, input_tokens, output_tokens, latency_ms, ip_hash, "
            "answer_version, persona) VALUES (11377, '{3}', %s, %s, 'lap_times', '[]', 'Old answer.', %s, "
            "'gemini-3.8-flash', false, 1, 1, 1, 'x', %s, 'fan')",
            (Q, "what was verstappen's best clean lap", Jsonb({"verified": True, "unverified_numbers": []}),
             ANSWER_VERSION))
    response = ask(client, Q, drivers=[3])
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["cached"] is True and body["trace"] is None and body["grounding"]["checked"] is None


def test_a_follow_up_sends_the_history_and_gets_its_own_cache_entry(api):
    client, model, db = api
    model.script += BEST_LAP
    ask(client, Q, drivers=[3])
    history = [{"question": "Who won?", "answer": "Russell won."}]
    model.script += [answer("Follow-up answer.")]
    body = ask(client, Q, drivers=[3], history=history).json()
    assert body["cached"] is False and model.requests == 3  # the same question with history is a new run
    text = json.dumps(model.last["history"][0])
    assert ("Earlier in this conversation" in text and "<question>Who won?</question>" in text
            and "<answer>Russell won.</answer>" in text)
    assert body["trace"]["follow_ups"] == 1
    again = ask(client, Q, drivers=[3], history=history).json()
    assert again["cached"] is True and again["answer_markdown"] == "Follow-up answer."
    with psycopg.connect(db) as conn:
        keys = [r[0] for r in conn.execute("SELECT question_normalized FROM ai_query_log ORDER BY created_at")]
    assert keys[0] == "what was verstappen's best clean lap"
    assert re.fullmatch(r"what was verstappen's best clean lap \[after [0-9a-f]{16}\]", keys[1])


def test_in_live_mode_earlier_answers_from_later_laps_never_reach_the_model(api):
    client, model, _ = api
    history = [{"question": "Who won?", "answer": "Russell won."},  # asked in Full race
               {"question": "Safety Car?", "answer": "Laps 31-35.", "cutoff_lap": 40}]  # before scrubbing back
    model.script += [answer("As of lap 20 of 51, Russell leads.")]
    body = ask(client, "And now?", cutoff_lap=20, history=history).json()
    text = json.dumps(model.last["history"][0])
    assert "Russell won" not in text and "Laps 31-35" not in text and body["trace"]["follow_ups"] == 0


def test_in_live_mode_earlier_answers_up_to_the_lap_are_kept(api):
    client, model, _ = api
    history = [{"question": "Who leads?", "answer": "Russell leads at lap 9.", "cutoff_lap": 9},
               {"question": "Safety Car?", "answer": "Laps 31-35.", "cutoff_lap": 40}]
    model.script += [answer("As of lap 20 of 51, Russell leads.")]
    body = ask(client, "And now?", cutoff_lap=20, history=history).json()
    text = json.dumps(model.last["history"][0])
    assert "Russell leads at lap 9." in text and "Laps 31-35" not in text and body["trace"]["follow_ups"] == 1


def test_in_full_race_mode_every_earlier_answer_is_kept(api):
    client, model, _ = api
    history = [{"question": "Who leads?", "answer": "Russell leads at lap 9.", "cutoff_lap": 9},
               {"question": "Who won?", "answer": "Russell won."}]
    model.script += [answer("Russell.")]
    assert ask(client, "And the gap?", history=history).json()["trace"]["follow_ups"] == 2


def test_a_card_question_names_the_card_and_caches_per_card(api):
    client, model, db = api
    model.script += BEST_LAP
    body = ask(client, Q, drivers=[3], card="result").json()
    assert 'pressed "Ask about this" on the Result card' in body["trace"]["context"]
    assert body["trace"]["card"] == "result"
    with psycopg.connect(db) as conn:
        assert conn.execute("SELECT question_normalized FROM ai_query_log").fetchone()[0].endswith(" [card result]")
    assert ask(client, Q, drivers=[3], card="result").json()["cached"] is True
    assert ask(client, Q, drivers=[3]).status_code == 503  # no card: another key, so a miss


@pytest.mark.parametrize("extra", [{"history": [{"question": "q", "answer": "a"}] * 3},
                                   {"history": [{"question": "q", "answer": "x" * 4001}]},
                                   {"history": [{"question": "  ", "answer": "a"}]},
                                   {"card": "weather"}])
def test_history_and_card_are_capped(api, extra):
    assert ask(api[0], "Why?", **extra).status_code == 422


def test_the_race_context_is_built_once_and_reused(api):
    from app.ai import context as context_module
    from app.services import session_cache

    client, model, _ = api
    session_cache.clear()
    model.script += [answer("Russell won."), answer("Leclerc was fourth.")]
    first = ask(client, "Who won?").json()["trace"]["timeline"][0]
    second = ask(client, "Where did Leclerc finish?").json()["trace"]["timeline"][0]
    assert (first["step"], first["detail"], second["detail"]) == ("context", {"cached": False}, {"cached": True})


def test_the_cached_context_is_rebuilt_when_the_data_changes(monkeypatch):
    from app.ai import context as context_module
    from app.services import session_cache

    session_cache.clear()
    counts, built = iter([(10, 1, 1, 0), (10, 1, 1, 0), (11, 1, 1, 0)]), []
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: next(counts))
    monkeypatch.setattr(context_module, "build_context", lambda conn, key: built.append(key) or object())
    hits = [context_module.cached_context(None, 7, clock=lambda: 0.0)[1] for _ in range(3)]
    assert hits == [False, True, False] and built == [7, 7]  # a new lap rebuilds it
    session_cache.clear()
