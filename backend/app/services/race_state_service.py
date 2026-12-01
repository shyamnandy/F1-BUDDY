"""The race at a moment (Phase 8 design §5.3, §6): lap, race time, track status, weather and the running order.

`compute_state` is pure (no database access), so the assistant's tool reuses it on an already-loaded context;
`race_state` loads the session, runs it and adds what the API shows (weather, acronyms, team colours).
"""

from __future__ import annotations

from dataclasses import asdict
from datetime import datetime, timedelta
from typing import Any

import psycopg

from app.analytics import race_state as rs
from app.analytics.race_periods import derive_race_periods
from app.repositories import reads
from app.services.analytics_service import SessionContext, load_context

PROVENANCE = {
    "order": "Derived from summed lap times; penalties appear in the final classification.",
    "track_status": "Derived from race control messages.",
    "weather": "Official (OpenF1 weather).",
}


def compute_state(ctx: SessionContext, statuses: dict[int, str], *, lap: int | None = None,
                  at: datetime | None = None) -> dict[str, Any]:
    """The state at the end of the leader's lap `lap`, or at the instant `at` (resolved to the most laps any car
    had completed by then); with neither, at the last lap. Raises ValueError for both, or a lap out of range."""
    if lap is not None and at is not None:
        raise ValueError("Use lap or at, not both.")
    if lap is not None and lap < 1:
        raise ValueError("Lap must be 1 or more.")
    times = rs.lap_times(ctx.laps)
    total_laps = max((len(t) for t in times.values()), default=0)
    if lap is not None and lap > total_laps:
        raise ValueError(f"Lap {lap} is beyond the last lap ({total_laps}).")

    start = rs.race_start(ctx.laps)
    if at is not None:
        lap = rs.laps_completed_at(times, start, at) if start is not None else 0
    elif lap is None:
        lap = total_laps

    order = rs.running_order(times, ctx.stints, lap, statuses, rs.unfinished_laps(ctx.laps)) if lap else []
    moment: datetime | None = None
    race_time_s: float | None = None
    if at is not None:
        moment = at
        race_time_s = round(max(0.0, (at - start).total_seconds()), 3) if start is not None else None
    elif order:
        race_time_s = order[0].cumulative_s
        moment = start + timedelta(seconds=race_time_s) if start is not None else None

    periods = derive_race_periods(ctx.race_control, ctx.session["year"])
    status, message = "GREEN", None
    if moment is not None:
        status = rs.track_status(periods, ctx.race_control, moment)
        message = rs.latest_message(ctx.race_control, moment)
    return {"lap": lap, "total_laps": total_laps, "moment": moment, "race_time_s": race_time_s,
            "track_status": status, "message": message, "order": order,
            "fastest_lap": rs.fastest_lap(ctx.laps, lap) if lap else None, "periods": periods}


def race_state(conn: psycopg.Connection, session_key: int, *, lap: int | None = None,
               at: datetime | None = None) -> dict[str, Any] | None:
    """The RaceState response; None for an unknown session. Raises ValueError as compute_state does."""
    ctx = load_context(conn, session_key)
    if ctx is None:
        return None
    statuses = {r["driver_number"]: r["status"] for r in reads.session_results(conn, session_key)}
    state = compute_state(ctx, statuses, lap=lap, at=at)
    moment = state["moment"]

    def acronym(number: int) -> str | None:
        return (ctx.drivers.get(number) or {}).get("name_acronym")

    def entry(row: rs.OrderRow) -> dict[str, Any]:
        team = ctx.drivers.get(row.driver_number) or {}
        fields = asdict(row)
        del fields["cumulative_s"]  # the gaps already express it
        return {**fields, "acronym": acronym(row.driver_number), "team_name": team.get("team_name"),
                "team_colour": team.get("team_colour")}

    message = state["message"]
    fastest = state["fastest_lap"]
    return {
        "session_key": session_key,
        "lap": state["lap"],
        "total_laps": state["total_laps"],
        "moment": moment,
        "race_time_s": state["race_time_s"],
        "track_status": {"status": state["track_status"], "message": None if message is None else {
            "date": message["date"], "lap": message["lap_number"], "category": message["category"],
            "flag": message["flag"], "message": message["message"]}},
        "weather": reads.weather_at(conn, session_key, moment) if moment is not None else None,
        "order": [entry(row) for row in state["order"]],
        "fastest_lap": None if fastest is None else {**fastest, "acronym": acronym(fastest["driver_number"])},
        "provenance": PROVENANCE,
    }
