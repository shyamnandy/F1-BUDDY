"""Server-sent events for POST /api/ai/query/stream: the loop's live steps, then the answer (or an error event).

The question runs in a daemon thread that reports to a queue. Nothing is streamed until the first item arrives: if
that item is an exception (an unknown session, a rate limit, no API key), it is raised so the caller answers with a
normal HTTP error. After streaming has begun, a failure becomes an `error` event, because the status is already 200.
If the client leaves, the generator is closed and the thread still finishes (and logs) its question."""

from __future__ import annotations

import json
import logging
import queue
import threading
from collections.abc import Callable, Iterator
from typing import Any

from app.utils.errors import ApiError

log = logging.getLogger(__name__)

KEEPALIVE = ": keepalive\n\n"
INTERNAL_MESSAGE = "The assistant failed while answering. Try again."


def sse(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, default=str)}\n\n"


def _error_frame(exc: BaseException) -> str:
    if isinstance(exc, ApiError):
        return sse("error", {"status": exc.status, "error": {"code": exc.code, "message": exc.message,
                                                             "details": None}})
    log.error("an AI stream failed", exc_info=exc)
    return sse("error", {"status": 500, "error": {"code": "internal_error", "message": INTERNAL_MESSAGE,
                                                  "details": None}})


def start_stream(run: Callable[[Callable[[dict], None]], dict], *, to_json: Callable[[dict], Any],
                 keepalive_s: float = 10.0) -> Iterator[str]:
    """Run `run(on_event)` in a daemon thread; return the SSE frames. Raises what `run` raised before any event."""
    items: queue.Queue[tuple[str, Any]] = queue.Queue()

    def work() -> None:
        try:
            items.put(("done", run(lambda event: items.put(("step", event)))))
        except BaseException as exc:  # noqa: BLE001 - whatever happened is reported to the stream, never lost
            items.put(("error", exc))

    threading.Thread(target=work, daemon=True, name="ai-stream").start()
    first = items.get()
    if first[0] == "error":
        raise first[1]

    def frames() -> Iterator[str]:
        kind, value = first
        while True:
            if kind == "step":
                yield sse("step", value)
            elif kind == "done":
                try:
                    yield sse("answer", to_json(value))
                except Exception as exc:  # a result the schema rejects is a server error, not a broken stream
                    yield _error_frame(exc)
                return
            elif kind == "error":
                yield _error_frame(value)
                return
            while True:
                try:
                    kind, value = items.get(timeout=keepalive_s)
                    break
                except queue.Empty:
                    yield KEEPALIVE

    return frames()
