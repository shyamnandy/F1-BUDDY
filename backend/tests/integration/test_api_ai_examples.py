"""GET /api/ai/examples: example questions per persona, with a saved answer only when verified, current and plain."""

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.types.json import Jsonb

from app.ai.examples import EXAMPLES
from app.ai.prompts import ANSWER_VERSION
from app.ai.service import normalise
from app.main import create_app

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(recorded_race_db):
    with TestClient(create_app(recorded_race_db, ai_client=None)) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def db(recorded_race_db):
    return recorded_race_db


@pytest.fixture(autouse=True)
def clean_log(db):
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("DELETE FROM ai_query_log")


def log_row(conn, persona, question_normalized, verified=True, version=ANSWER_VERSION):
    conn.execute(
        "INSERT INTO ai_query_log (session_key, drivers, question, question_normalized, intent, tool_calls, "
        "answer_markdown, grounding, model, fallback_used, input_tokens, output_tokens, latency_ms, ip_hash, "
        "answer_version, persona) VALUES (11377, '{}', %s, %s, 'test', '[]', 'An answer.', %s, "
        "'gemini-3.5-flash-lite', false, 1, 1, 1, 'x', %s, %s)",
        (question_normalized, question_normalized, Jsonb({"verified": verified, "unverified_numbers": []}), version,
         persona))


def test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona(client, db):
    fan = EXAMPLES["fan"]
    won, moments, teammates, fastest = fan[0].question, fan[1].question, fan[2].question, fan[4].question
    with psycopg.connect(db, autocommit=True) as conn:
        log_row(conn, "fan", normalise(won))                                   # saved
        log_row(conn, "fan", normalise(moments), verified=False)               # not verified
        log_row(conn, "fan", normalise(fastest), version="older")              # older prompt
        log_row(conn, "fan", normalise(teammates) + " [page overview]")        # a live question with page context
        log_row(conn, "engineer", normalise(EXAMPLES["engineer"][0].question)) # another persona
    r = client.get("/api/ai/examples", params={"session_key": 11377, "persona": "fan"}).json()
    assert [i["question"] for i in r["items"]] == [e.question for e in EXAMPLES["fan"]]
    saved = {i["question"]: i["saved"] for i in r["items"]}
    assert saved[won]["model"] == "gemini-3.5-flash-lite" and saved[won]["answered_at"] and saved[won]["answer_markdown"]
    assert saved[won]["limitations"]
    assert saved[moments] is None and saved[fastest] is None and saved[teammates] is None


def test_engineer_examples_are_their_own(client):
    r = client.get("/api/ai/examples", params={"session_key": 11377, "persona": "engineer"}).json()
    assert len(r["items"]) == 7 and r["items"][-1]["segment"] == "Data trust"


@pytest.mark.parametrize("params, status", [({"session_key": 424242, "persona": "fan"}, 404),
                                            ({"session_key": 11377, "persona": "boss"}, 422), ({"persona": "fan"}, 422)])
def test_bad_requests(client, params, status):
    assert client.get("/api/ai/examples", params=params).status_code == status


def test_a_saved_example_brings_its_tools_checks_and_trace(client, db):
    question = EXAMPLES["fan"][0].question
    tool_calls = [{"name": "get_race_result", "arguments": {"top": 3}, "duration_ms": 12, "is_error": False,
                   "result": {"results": [], "data_used": {"results": 22}, "limitations": ["Replay data."]}},
                  {"name": "get_lap_times", "arguments": {}, "duration_ms": 4, "is_error": True,
                   "result": {"error": "invalid_arguments", "message": "drivers is required"}}]
    trace = {"timeline": [{"step": "context", "at_ms": 0, "ms": 5, "detail": {}}], "context": "Session 11377: x",
             "follow_ups": 0, "card": None, "run_ms": 40}
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute(
            "INSERT INTO ai_query_log (session_key, drivers, question, question_normalized, intent, tool_calls, "
            "answer_markdown, grounding, model, fallback_used, input_tokens, output_tokens, latency_ms, ip_hash, "
            "answer_version, persona, trace) VALUES (11377, '{}', %s, %s, 'result', %s, 'An answer.', %s, "
            "'gemini-3.5-flash-lite', true, 900, 60, 1, 'x', %s, 'fan', %s)",
            (question, normalise(question), Jsonb(tool_calls),
             Jsonb({"verified": True, "unverified_numbers": [], "checked": 4}), ANSWER_VERSION, Jsonb(trace)))
    r = client.get("/api/ai/examples", params={"session_key": 11377, "persona": "fan"}).json()
    saved = r["items"][0]["saved"]
    assert saved["tool_calls"][0] == {"name": "get_race_result", "arguments": {"top": 3}, "duration_ms": 12,
                                      "is_error": False, "data_used": {"results": 22}, "error": None}
    assert saved["tool_calls"][1]["is_error"] is True and saved["tool_calls"][1]["error"] == "drivers is required"
    assert all("result" not in call for call in saved["tool_calls"])
    assert saved["grounding"] == {"verified": True, "unverified_numbers": [], "checked": 4}
    assert saved["usage"] == {"input_tokens": 900, "output_tokens": 60} and saved["fallback_used"] is True
    assert saved["trace"]["timeline"][0]["step"] == "context" and saved["trace"]["run_ms"] == 40


def test_null_token_counts_do_not_break_a_saved_example(client, db):
    question = EXAMPLES["fan"][0].question
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute(
            "INSERT INTO ai_query_log (session_key, drivers, question, question_normalized, intent, tool_calls, "
            "answer_markdown, grounding, model, fallback_used, input_tokens, output_tokens, latency_ms, ip_hash, "
            "answer_version, persona) VALUES (11377, '{}', %s, %s, 'result', '[]'::jsonb, 'An answer.', %s, "
            "'gemini-3.5-flash-lite', false, NULL, NULL, 1, 'x', %s, 'fan')",
            (question, normalise(question), Jsonb({"verified": True, "unverified_numbers": [], "checked": 1}),
             ANSWER_VERSION))
    r = client.get("/api/ai/examples", params={"session_key": 11377, "persona": "fan"})
    assert r.status_code == 200
    assert r.json()["items"][0]["saved"]["usage"] == {"input_tokens": 0, "output_tokens": 0}
