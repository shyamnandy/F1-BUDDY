"""POST /api/ai/query/stream on the recorded MVP session, with a scripted model instead of Gemini."""

import json

import pytest

from app.ai.llm_client import QuotaExceeded
from app.auth.limiter import RateLimiter
from test_api_ai import BEST_LAP, Q, answer, api, app_and_model  # noqa: F401 - the fixtures are reused

pytestmark = pytest.mark.integration


def stream(client, question=Q, **extra):
    return client.post("/api/ai/query/stream", json={"session_key": 11377, "question": question, **extra})


def frames(response):
    out = []
    for block in response.text.split("\n\n"):
        if not block or block.startswith(":"):
            continue
        event, data = block.split("\n")
        out.append((event.removeprefix("event: "), json.loads(data.removeprefix("data: "))))
    return out


def test_the_stream_relays_each_step_then_the_answer(api):
    client, model, _ = api
    model.script += BEST_LAP
    response = stream(client, drivers=[3])
    assert response.status_code == 200 and response.headers["content-type"].startswith("text/event-stream")
    assert response.headers["cache-control"] == "no-cache" and response.headers["x-accel-buffering"] == "no"
    got = frames(response)
    assert [d["step"] for e, d in got[:-1] if e == "step"] == ["context", "model", "tools", "model", "grounding"]
    event, body = got[-1]
    assert event == "answer" and body["cached"] is False and body["trace"]["timeline"]
    assert body["answer_markdown"].startswith("**Observed:**")


def test_a_cached_answer_streams_just_the_answer(api):
    client, model, _ = api
    model.script += BEST_LAP
    stream(client, drivers=[3])
    got = frames(stream(client, drivers=[3]))
    assert [e for e, _ in got] == ["answer"] and got[0][1]["cached"] is True


def test_a_follow_up_and_a_card_reach_the_stream(api):
    client, model, _ = api
    model.script += [answer("Fine.")]
    got = frames(stream(client, "And Leclerc?", card="result", history=[{"question": "Who won?", "answer": "Russell."}]))
    assert got[-1][1]["trace"]["follow_ups"] == 1 and got[-1][1]["trace"]["card"] == "result"


def test_an_unknown_session_is_a_plain_404(api):
    client, _, _ = api
    response = client.post("/api/ai/query/stream", json={"session_key": 424242, "question": "Who won?"})
    assert response.status_code == 404 and response.headers["content-type"].startswith("application/json")
    assert response.json()["error"]["code"] == "not_found"


def test_a_bad_body_is_a_plain_422(api):
    assert stream(api[0], card="weather").status_code == 422


def test_the_hourly_limit_is_a_plain_429_before_the_stream_starts(api):
    client, model, _ = api
    client.app.state.ai_ip_limiter = RateLimiter(limit=1, window_s=3600)
    model.script += [answer("A.")]
    assert stream(client, "Question 1?").status_code == 200
    response = stream(client, "Question 2?")
    assert response.status_code == 429 and response.json()["error"]["code"] == "rate_limited"
    assert "retry-after" in response.headers and model.requests == 1


def test_a_quota_failure_after_steps_arrives_as_an_error_event(api):
    client, model, _ = api
    model.script += [QuotaExceeded("daily"), QuotaExceeded("daily")]
    response = stream(client)
    assert response.status_code == 200
    got = frames(response)
    assert [e for e, _ in got][0] == "step" and got[-1][0] == "error"
    assert got[-1][1]["status"] == 429 and got[-1][1]["error"]["code"] == "ai_quota"
    assert got[0][1]["step"] == "context" and any(d["step"] == "model" for _, d in got[:-1])
