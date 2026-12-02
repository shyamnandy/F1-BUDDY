"""The Gemini adapter (spec §11.2): Interactions API responses become plain dicts, and errors become quota or
availability errors the loop can act on. No network: responses and errors are built by hand from the documented
shapes (ai.google.dev/api/interactions-api; QuotaFailure / RetryInfo in 429 bodies)."""

import json

import pytest

from app.ai.llm_client import ModelUnavailable, QuotaExceeded, classify_error, http_options, parse_turn


def body_429(quota_id, retry="37s", message="You exceeded your current quota."):
    return json.dumps({"error": {"code": 429, "message": message, "status": "RESOURCE_EXHAUSTED", "details": [
        {"@type": "type.googleapis.com/google.rpc.QuotaFailure",
         "violations": [{"quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",
                         "quotaId": quota_id}]},
        {"@type": "type.googleapis.com/google.rpc.RetryInfo", "retryDelay": retry}]}})


class FakeHttpError(Exception):
    """What google-genai's Interactions client raises: status_code and the raw JSON body."""

    def __init__(self, status_code, body):
        super().__init__(f"HTTP {status_code}")
        self.status_code, self.body = status_code, body


def test_a_daily_quota_429_is_terminal_for_the_day():
    err = classify_error(FakeHttpError(429, body_429("GenerateRequestsPerDayPerProjectPerModel-FreeTier", "34s")))
    assert isinstance(err, QuotaExceeded) and err.kind == "daily"


def test_a_per_minute_429_carries_its_retry_delay():
    err = classify_error(FakeHttpError(429, body_429("GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "3.9s")))
    assert isinstance(err, QuotaExceeded) and (err.kind, err.retry_after_s) == ("minute", 3.9)


def test_limit_zero_means_the_model_has_no_free_quota():
    body = body_429("GenerateRequestsPerDayPerProjectPerModel-FreeTier",
                    message="Quota exceeded for metric: generate_content_free_tier_requests, limit: 0")
    assert classify_error(FakeHttpError(429, body)).kind == "none"


def test_a_429_without_details_is_treated_as_per_minute_with_its_message_delay():
    err = classify_error(FakeHttpError(429, '{"error": {"message": "Resource exhausted. Please retry in 12.5s."}}'))
    assert (err.kind, err.retry_after_s) == ("minute", 12.5)


@pytest.mark.parametrize(("status", "fragment"), [(503, "overloaded"), (500, "unavailable"), (403, "key"),
                                                  (400, "rejected")])
def test_other_failures_are_unavailable_with_a_reason(status, fragment):
    err = classify_error(FakeHttpError(status, '{"error": {"message": "x"}}'))
    assert isinstance(err, ModelUnavailable) and fragment in str(err)


def test_only_a_503_counts_as_overloaded():
    assert classify_error(FakeHttpError(503, "{}")).overloaded is True
    assert classify_error(FakeHttpError(500, "{}")).overloaded is False


class APITimeoutError(Exception):
    """Named like google-genai's timeout error."""


@pytest.mark.parametrize("exc", [APITimeoutError(), TimeoutError("timed out")])
def test_a_timeout_counts_as_overloaded_so_the_other_model_can_answer(exc):
    err = classify_error(exc)
    assert isinstance(err, ModelUnavailable) and err.overloaded and "time" in str(err)


def test_calls_time_out_after_30_seconds():
    assert http_options().timeout == 30_000  # milliseconds; real answers took 1-4 s


def test_a_network_failure_is_unavailable():
    assert isinstance(classify_error(ConnectionError("reset")), ModelUnavailable)


def test_the_sdks_own_retries_are_switched_off():
    # interactions.create retries 408/409/429/5xx four times by default; the spec forbids retry loops.
    assert http_options().retry_options.attempts == 1


# ------------------------------------------------------------------ parsing a turn

THOUGHT = {"type": "thought", "signature": "c2lnbmF0dXJl", "summary": None}


def test_function_calls_are_listed_and_the_steps_kept_unchanged():
    steps = [THOUGHT,
             {"type": "function_call", "id": "c1", "name": "get_lap_times", "arguments": {"drivers": ["VER"]}},
             {"type": "function_call", "id": "c2", "name": "lookup_knowledge", "arguments": {"topic": "tyres"}}]
    turn = parse_turn(steps, "requires_action", {"total_input_tokens": 900, "total_output_tokens": 40,
                                                 "total_thought_tokens": 30, "total_tokens": 970})
    assert [c["id"] for c in turn.function_calls] == ["c1", "c2"] and turn.text == ""
    assert turn.steps is steps and turn.steps[0] == THOUGHT  # resent exactly as received (signatures)
    assert turn.usage == {"input_tokens": 900, "output_tokens": 70, "total_tokens": 970}


def test_the_answer_text_is_joined_from_model_output():
    steps = [THOUGHT, {"type": "model_output", "content": [{"type": "text", "text": "VER was "},
                                                           {"type": "text", "text": "0.365 s slower."}]}]
    turn = parse_turn(steps, "completed", None)
    assert turn.text == "VER was 0.365 s slower." and turn.function_calls == [] and turn.usage["total_tokens"] == 0


@pytest.mark.parametrize(("steps", "status", "reason"), [
    ([{"type": "model_output", "content": None, "error": {"code": "SAFETY", "message": "blocked"}}], "completed",
     "blocked"),
    ([], "completed", "empty"),
    ([{"type": "model_output", "content": [{"type": "text", "text": "partial"}]}], "incomplete", "incomplete"),
    ([], "failed", "failed"),
])
def test_blocked_empty_or_unfinished_turns_say_why(steps, status, reason):
    assert reason in parse_turn(steps, status, None).problem


def test_without_a_relay_the_sdk_talks_to_google_directly():
    options = http_options()
    assert options.base_url is None and not options.headers


def test_the_relay_settings_reach_the_sdk():
    options = http_options(base_url="https://f1-buddy.vercel.app/api/gemini/", relay_secret="s3")
    assert options.base_url == "https://f1-buddy.vercel.app/api/gemini/"
    assert options.headers == {"x-relay-secret": "s3"}
    assert options.retry_options.attempts == 1 and options.timeout == 30_000


def test_the_client_reads_the_relay_from_the_environment(monkeypatch):
    from app.ai.llm_client import GeminiClient

    monkeypatch.setenv("GEMINI_BASE_URL", " https://relay.example/api/gemini/ ")
    monkeypatch.setenv("GEMINI_RELAY_SECRET", "s3")
    client = GeminiClient.from_env("KEY")
    assert (client.base_url, client.relay_secret) == ("https://relay.example/api/gemini/", "s3")
    assert "s3" not in repr(client)  # the secret never shows up in logs
    monkeypatch.setenv("GEMINI_BASE_URL", "")
    monkeypatch.delenv("GEMINI_RELAY_SECRET")
    assert GeminiClient.from_env("KEY").base_url is None
