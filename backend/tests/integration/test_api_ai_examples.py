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
