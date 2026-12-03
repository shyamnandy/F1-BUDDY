"""A small per-process cache for expensive per-session results (the AI context, the pace table).

Entries are kept in memory (the API runs one worker) and rebuilt when the session's row counts change (a replay
adds data) or after CACHE_TTL_S. Each `kind` keeps at most CACHE_SESSIONS entries; a `variant` (such as a live-mode
cutoff lap) keeps its own entry within its kind.
"""

from __future__ import annotations

import threading
import time
from typing import Any, Callable

import psycopg

CACHE_TTL_S = 600.0
CACHE_SESSIONS = 3
_cache: dict[tuple[str, int, Any], tuple[tuple, float, Any]] = {}
_cache_lock = threading.Lock()


def fingerprint(conn: psycopg.Connection, session_key: int) -> tuple:
    """Row counts that change whenever a replay adds data (laps, stops, race control, the classification)."""
    return tuple(conn.execute(
        "SELECT (SELECT count(*) FROM laps WHERE session_key = %(s)s), "
        "(SELECT count(*) FROM pit_stops WHERE session_key = %(s)s), "
        "(SELECT count(*) FROM race_control_messages WHERE session_key = %(s)s), "
        "(SELECT count(*) FROM session_results WHERE session_key = %(s)s)", {"s": session_key}).fetchone())


def cached(kind: str, conn: psycopg.Connection, session_key: int, build: Callable[[], Any],
           clock=time.monotonic, variant: Any = None) -> tuple[Any, bool]:
    """`build()` kept per (kind, session, variant). Returns (value, hit). A None result (unknown session) isn't kept."""
    fp, now = fingerprint(conn, session_key), clock()
    with _cache_lock:
        entry = _cache.get((kind, session_key, variant))
        if entry is not None and entry[0] == fp and now - entry[1] < CACHE_TTL_S:
            return entry[2], True
    value = build()
    if value is not None:
        with _cache_lock:
            _cache[(kind, session_key, variant)] = (fp, now, value)
            same = [k for k in _cache if k[0] == kind]
            while len(same) > CACHE_SESSIONS:
                oldest = min(same, key=lambda k: _cache[k][1])
                _cache.pop(oldest)
                same.remove(oldest)
    return value, False


def clear() -> None:
    with _cache_lock:
        _cache.clear()
