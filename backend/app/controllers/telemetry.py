"""GET /api/telemetry (spec §12, §8.4): one driver, one lap or a window of at most 10 minutes, at most 2,000 points."""

from __future__ import annotations

from datetime import datetime, timedelta

from fastapi import APIRouter, Query, Request

from app.analytics.downsample import lttb_indices
from app.repositories import reads
from app.schemas.api import Telemetry
from app.utils.errors import invalid, not_found

router = APIRouter(prefix="/api", tags=["telemetry"])

MAX_WINDOW = timedelta(minutes=10)
MAX_POINTS = 2000


def _without_placeholders(sample: dict) -> tuple[dict, bool]:
    """Placeholder readings (verification notes §3.3) become missing values; report whether any were found."""
    cleaned = dict(sample)
    found = False
    if cleaned["brake"] is not None and cleaned["brake"] not in (0, 100):
        cleaned["brake"], found = None, True
    if cleaned["throttle"] is not None and not 0 <= cleaned["throttle"] <= 100:
        cleaned["throttle"], found = None, True
    if cleaned["n_gear"] is not None and not 0 <= cleaned["n_gear"] <= 8:
        cleaned["n_gear"], found = None, True
    return cleaned, found


@router.get("/telemetry", response_model=Telemetry)
def get_telemetry(
    request: Request,
    session_key: int,
    driver_number: int = Query(ge=0, le=99),
    lap_number: int | None = Query(None, ge=1, le=200),
    start: datetime | None = None,
    end: datetime | None = None,
    until: datetime | None = Query(None, description="replay clock: nothing after this instant"),
    max_points: int = Query(MAX_POINTS, ge=10, le=MAX_POINTS),
):
    by_lap, by_window = lap_number is not None, start is not None or end is not None
    if by_lap == by_window:
        raise invalid("Give either lap_number, or both start and end.")
    for value in (start, end, until):
        if value is not None and value.tzinfo is None:
            raise invalid("Timestamps need a timezone (e.g. a trailing Z).")

    with request.app.state.pool.connection() as conn:
        if by_lap:
            window = reads.lap_window(conn, session_key, driver_number, lap_number)
            if window is None:
                raise not_found(f"Lap {lap_number} of driver {driver_number} in session {session_key} is not in the database.")
            start, end = window
        else:
            if start is None or end is None or not start < end:
                raise invalid("start must be before end, and both are required for a time window.")
            if end - start > MAX_WINDOW:
                raise invalid("A time window can be at most 10 minutes.")
        upper = min(end, until + timedelta(microseconds=1)) if until is not None else end
        rows = reads.telemetry(conn, session_key, driver_number, start, upper) if start < upper else []

    cleaned, placeholders = [], 0
    for row in rows:
        sample, found = _without_placeholders(row)
        cleaned.append(sample)
        placeholders += found
    total = len(cleaned)
    if total > max_points:
        indices = lttb_indices([p["date"].timestamp() for p in cleaned], [p["speed"] for p in cleaned], max_points)
        cleaned = [cleaned[i] for i in indices]
    return {"session_key": session_key, "driver_number": driver_number, "lap_number": lap_number, "start": start,
            "end": end, "total_points": total, "downsampled": total > max_points,
            "placeholder_samples": placeholders, "points": cleaned}
