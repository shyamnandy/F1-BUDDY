"""What the producer asks OpenF1 for: reference data, and car data window by window (spec §5)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Protocol

from app.normalizer import parse_timestamp

REFERENCE_ENDPOINTS = ("sessions", "drivers", "laps", "stints", "pit", "race_control", "weather", "session_result")
ENDPOINT_EVENT_TYPE = {"sessions": "session", "drivers": "driver", "laps": "lap", "stints": "stint",
                       "pit": "pit", "race_control": "race_control", "weather": "weather",
                       "session_result": "session_result"}


class Source(Protocol):
    def get(self, endpoint: str, *filters: str) -> list[dict[str, Any]]: ...


def query_time(value: datetime) -> str:
    """UTC timestamp for a filter, without '+00:00' (a '+' in a query string decodes as a space)."""
    return value.astimezone(timezone.utc).replace(tzinfo=None).isoformat(timespec="microseconds")


def session_windows(start: datetime, end: datetime, seconds: int, *,
                    since: datetime | None = None, until: datetime | None = None) -> list[tuple[datetime, datetime]]:
    """Half-open [from, to) windows covering the session (or the part of it asked for), with no gaps.

    Never reaches outside the session: OpenF1 returns car data from before it (even the previous day).
    """
    lo = max(start, since) if since else start
    hi = min(end, until) if until else end
    windows = []
    while lo < hi:
        nxt = min(lo + timedelta(seconds=seconds), hi)
        windows.append((lo, nxt))
        lo = nxt
    return windows


class Fetcher:
    def __init__(self, client: Source) -> None:
        self.client = client

    def reference(self, session_key: int) -> dict[str, list[dict[str, Any]]]:
        return {endpoint: self.client.get(endpoint, f"session_key={session_key}") for endpoint in REFERENCE_ENDPOINTS}

    def car_window(self, session_key: int, drivers: list[int], start: datetime, end: datetime) -> list[dict[str, Any]]:
        """Every listed driver's samples in [start, end), merged and sorted by time."""
        merged: list[dict[str, Any]] = []
        for driver in drivers:
            merged += self.client.get("car_data", f"session_key={session_key}", f"driver_number={driver}",
                                      f"date>={query_time(start)}", f"date<{query_time(end)}")
        merged.sort(key=lambda row: parse_timestamp(row["date"]))
        return merged
