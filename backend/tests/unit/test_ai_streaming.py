"""The SSE relay behind POST /api/ai/query/stream: framing, error handling before and after the stream starts."""

import json
import threading
import time

import pytest

from app.ai.streaming import INTERNAL_MESSAGE, KEEPALIVE, sse, start_stream
from app.utils.errors import ApiError


def parse(frame):
    event, data = frame.rstrip("\n").split("\n")
    return event.removeprefix("event: "), json.loads(data.removeprefix("data: "))


def test_a_frame_is_an_event_line_and_a_json_data_line():
    assert sse("step", {"step": "context", "name": "é"}) == 'event: step\ndata: {"step": "context", "name": "é"}\n\n'


def test_events_then_the_answer_are_framed_in_order():
    def run(emit):
        emit({"step": "context"})
        emit({"step": "model", "call": 1})
        return {"answer_markdown": "Hi"}

    frames = list(start_stream(run, to_json=lambda r: r))
    assert frames == [sse("step", {"step": "context"}), sse("step", {"step": "model", "call": 1}),
                      sse("answer", {"answer_markdown": "Hi"})]


def test_a_result_with_no_events_streams_just_the_answer():
    assert list(start_stream(lambda emit: {"a": 1}, to_json=lambda r: r)) == [sse("answer", {"a": 1})]


def test_an_error_before_any_event_is_raised_not_streamed():
    def run(emit):
        raise ApiError(429, "rate_limited", "Question limit reached for now.")

    with pytest.raises(ApiError) as caught:
        start_stream(run, to_json=lambda r: r)
    assert caught.value.status == 429


def test_a_failure_after_steps_becomes_an_error_frame():
    def run(emit):
        emit({"step": "context"})
        raise ApiError(429, "ai_quota", "AI quota reached for today.")

    frames = list(start_stream(run, to_json=lambda r: r))
    assert frames[0] == sse("step", {"step": "context"})
    assert parse(frames[1]) == ("error", {"status": 429, "error": {"code": "ai_quota",
                                                                   "message": "AI quota reached for today.",
                                                                   "details": None}})
    assert len(frames) == 2


def test_an_unexpected_exception_becomes_a_generic_error_frame(caplog):
    def run(emit):
        emit({"step": "context"})
        raise RuntimeError("secret internals")

    frames = list(start_stream(run, to_json=lambda r: r))
    assert parse(frames[-1]) == ("error", {"status": 500, "error": {"code": "internal_error",
                                                                    "message": INTERNAL_MESSAGE, "details": None}})
    assert "secret internals" not in frames[-1] and "secret internals" in caplog.text


def test_a_result_the_schema_rejects_is_an_error_frame_not_a_broken_stream():
    def bad(result):
        raise ValueError("not an AiAnswer")

    frames = list(start_stream(lambda emit: {"x": 1}, to_json=bad))
    assert parse(frames[-1])[1]["status"] == 500


def test_a_quiet_wait_sends_keepalive_comments():
    def run(emit):
        emit({"step": "context"})
        time.sleep(0.08)
        return {"a": 1}

    frames = list(start_stream(run, to_json=lambda r: r, keepalive_s=0.01))
    assert frames[0] == sse("step", {"step": "context"}) and frames[-1] == sse("answer", {"a": 1})
    assert KEEPALIVE == ": keepalive\n\n" and frames.count(KEEPALIVE) >= 2


def test_the_work_finishes_even_if_the_client_leaves():
    done = threading.Event()

    def run(emit):
        emit({"step": "context"})
        emit({"step": "model"})
        done.set()
        return {"a": 1}

    stream = start_stream(run, to_json=lambda r: r)
    next(stream)
    stream.close()  # the client disconnected
    assert done.wait(2)
