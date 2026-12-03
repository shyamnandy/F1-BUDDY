"""The race at a moment (Phase 8 design §5.3, §6): lap, race time, track status, weather and the running order.

`compute_state` is pure (no database access), so the assistant's tool reuses it on an already-loaded context;
`race_state` loads the session, runs it and adds what the API shows (weather, acronyms, team colours).
"""

from __future__ import annotations

import time
from dataclasses import asdict
from datetime import datetime, timedelta
from typing import Any

import psycopg

from app.analytics import race_progress as rp
from app.analytics import race_state as rs
from app.analytics import race_story as story_mod
from app.analytics import pace as pace_mod
from app.analytics import sectors as sec
from app.analytics import takeaways as takeaways_mod
from app.analytics.cutoff import cut_session
from app.analytics.race_periods import derive_race_periods
from app.anomaly_detection.methods import METHOD_VERSION
from app.repositories import anomalies as anomaly_repo
from app.repositories import reads
from app.services import session_cache
from app.services.analytics_service import SessionContext, classify, load_context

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


PROGRESS_PROVENANCE = {
    "positions": "Derived from summed lap times; penalties appear in the final classification.",
    "stints": "OpenF1 stints; a pit-lane pass without new tyres is merged.",
}


def _official_order(ctx: SessionContext, results: list[dict[str, Any]], times: dict[int, list[float]],
                    total_laps: int, statuses: dict[int, str], unfinished: Any) -> list[int]:
    """Official classification order, then cars missing from it in the last lap's running order."""
    derived = [row.driver_number for row in rs.running_order(times, ctx.stints, total_laps, statuses, unfinished)]
    listed = [r["driver_number"] for r in results]
    return listed + [d for d in derived if d not in set(listed)]


def race_progress(conn: psycopg.Connection, session_key: int) -> dict[str, Any] | None:
    """The RaceProgress response (every car's lap-by-lap position, gap and tyre stints); None for an unknown
    session. Drivers follow the official classification, else the last lap's derived order."""
    ctx = load_context(conn, session_key)
    if ctx is None:
        return None
    results = reads.session_results(conn, session_key)
    statuses = {r["driver_number"]: r["status"] for r in results}
    times = rs.lap_times(ctx.laps)
    total_laps = max((len(t) for t in times.values()), default=0)
    unfinished = rs.unfinished_laps(ctx.laps)
    points = rp.progress_points(times, ctx.stints, statuses, unfinished, total_laps)
    bars = rp.stint_bars(ctx.stints)

    official = {r["driver_number"]: r for r in results}
    order = _official_order(ctx, results, times, total_laps, statuses, unfinished)

    def driver(number: int) -> dict[str, Any]:
        info = ctx.drivers.get(number) or {}
        result = official.get(number)
        return {"driver_number": number, "acronym": info.get("name_acronym"), "team_name": info.get("team_name"),
                "team_colour": info.get("team_colour"),
                "final_position": None if result is None else result["position"],
                "status": None if result is None else result["status"],
                "last_lap": len(times.get(number, [])), "points": points.get(number, []),
                "stints": bars.get(number, [])}

    return {"session_key": session_key, "total_laps": total_laps, "drivers": [driver(n) for n in order],
            "provenance": PROGRESS_PROVENANCE}


SECTOR_PROVENANCE = {
    "sectors": "Official sector times; lap 1, pit in/out laps and Safety Car, VSC and red-flag laps are left out.",
    "top_speed": "Highest speed-trap reading (official).",
}


def _results(conn: psycopg.Connection, session_key: int, up_to_lap: int | None) -> list[dict[str, Any]]:
    """The official classification, or none while the race is cut at a lap (live mode): it would tell the end."""
    return [] if up_to_lap is not None else reads.session_results(conn, session_key)


def _load(conn: psycopg.Connection, session_key: int, up_to_lap: int | None) -> SessionContext | None:
    ctx = load_context(conn, session_key)
    return cut_session(ctx, up_to_lap) if ctx is not None and up_to_lap is not None else ctx


def sectors(conn: psycopg.Connection, session_key: int, up_to_lap: int | None = None) -> dict[str, Any] | None:
    """The Sectors response; None for an unknown session. Drivers are in official order, as in race_progress.
    With `up_to_lap`, only laps up to it count and drivers follow the running order at that lap."""
    ctx = _load(conn, session_key, up_to_lap)
    if ctx is None:
        return None
    results = _results(conn, session_key, up_to_lap)
    statuses = {r["driver_number"]: r["status"] for r in results}
    times = rs.lap_times(ctx.laps)
    total_laps = max((len(t) for t in times.values()), default=0)
    order = _official_order(ctx, results, times, total_laps, statuses, rs.unfinished_laps(ctx.laps))

    summary = sec.race_sector_summary(ctx.laps, ctx.pits, derive_race_periods(ctx.race_control, ctx.session["year"]),
                                      total_laps)

    def acronym(number: int) -> str | None:
        return (ctx.drivers.get(number) or {}).get("name_acronym")

    drivers = []
    for number in order:
        row = summary["drivers"].get(number)
        if row is None:
            row = {"laps_used": 0, "best": [None] * 3, "median": [None] * 3, "top_speed_kmh": None}
        drivers.append({"driver_number": number, "acronym": acronym(number),
                        "team_colour": (ctx.drivers.get(number) or {}).get("team_colour"), **row})
    return {"session_key": session_key,
            "field_best": [{**b, "acronym": acronym(b["driver_number"])} for b in summary["field_best"]],
            "drivers": drivers, "provenance": SECTOR_PROVENANCE}


PACE_PROVENANCE = {
    "pace": "Derived from official lap times; clean laps only (lap 1, pit in/out laps, SC/VSC/red-flag laps and "
            "laps with incomplete telemetry are left out).",
    "degradation": "Trend of clean-lap times within a stint; fuel burn-off is mixed in (fuel load isn't in the data).",
}


def pace(conn: psycopg.Connection, session_key: int, clock=time.monotonic,
         up_to_lap: int | None = None) -> dict[str, Any] | None:
    """The Pace response; None for an unknown session. Cached per session like the AI context (classifying every
    driver took about 6 s on Render's 0.1 CPU); rebuilt when the row counts change or after the cache's TTL.
    With `up_to_lap`, only laps up to it count (live mode), cached apart from the whole race."""
    if up_to_lap is None:
        return session_cache.cached("pace", conn, session_key, lambda: _pace(conn, session_key), clock)[0]
    return session_cache.cached("pace_cut", conn, session_key, lambda: _pace(conn, session_key, up_to_lap), clock,
                                variant=up_to_lap)[0]


def _cut_classes(conn: psycopg.Connection, session_key: int, up_to_lap: int) -> tuple[SessionContext, list] | None:
    """The race cut at a lap and its laps classified, taken from the assistant's cached race context: classifying
    from scratch runs the telemetry completeness query, and a live dashboard asks for a new cut every lap."""
    from app.ai.context import cached_context, cached_cut_context  # local: app.ai.tools imports this module

    ai, _ = cached_context(conn, session_key)
    if ai is None:
        return None
    cut, _ = cached_cut_context(conn, ai, up_to_lap)
    return cut.analytics, cut.classes


def _pace(conn: psycopg.Connection, session_key: int, up_to_lap: int | None = None) -> dict[str, Any] | None:
    if up_to_lap is None:
        ctx = load_context(conn, session_key)
        if ctx is None:
            return None
        classes = None
    else:
        found = _cut_classes(conn, session_key, up_to_lap)
        if found is None:
            return None
        ctx, classes = found
    results = _results(conn, session_key, up_to_lap)
    statuses = {r["driver_number"]: r["status"] for r in results}
    times = rs.lap_times(ctx.laps)
    total_laps = max((len(t) for t in times.values()), default=0)
    order = _official_order(ctx, results, times, total_laps, statuses, rs.unfinished_laps(ctx.laps))
    if classes is None:
        classes, _, _ = classify(conn, ctx, sorted({lap["driver_number"] for lap in ctx.laps}))
    table = pace_mod.pace_table(classes, ctx.stints, order)
    for row in table["drivers"]:
        info = ctx.drivers.get(row["driver_number"]) or {}
        row["acronym"] = info.get("name_acronym")
        row["team_colour"] = info.get("team_colour")
    return {"session_key": session_key, **table, "provenance": PACE_PROVENANCE}


STORY_PROVENANCE = {"official": "Official (race control, results).",
                    "derived": "Derived from lap times; official once the classification is published."}


def _story_parts(ctx: SessionContext, results: list[dict[str, Any]]) -> tuple[dict[int, list[float]], int, list[dict]]:
    times = rs.lap_times(ctx.laps)
    total_laps = max((len(t) for t in times.values()), default=0)
    moments = story_mod.race_story(
        times=times, laps=ctx.laps, periods=derive_race_periods(ctx.race_control, ctx.session["year"]),
        messages=ctx.race_control, results=results, drivers=ctx.drivers, total_laps=total_laps)
    return times, total_laps, moments


def story(conn: psycopg.Connection, session_key: int) -> dict[str, Any] | None:
    """The RaceStory response; None for an unknown session."""
    ctx = load_context(conn, session_key)
    if ctx is None:
        return None
    _, _, moments = _story_parts(ctx, reads.session_results(conn, session_key))
    return {"session_key": session_key, "moments": moments}


def _strongest_anomaly(conn: psycopg.Connection, session_key: int) -> dict[str, Any] | None:
    """None when detection has not completed for this session; anomaly_id None when it found nothing."""
    _, completed = anomaly_repo.runs(conn, session_key, METHOD_VERSION)
    if completed is None:
        return None
    _, rows = anomaly_repo.list_anomalies(conn, session_key, METHOD_VERSION, driver_number=None, lap_number=None,
                                          types=[], severities=[], order="severity", limit=1, offset=0)
    if not rows:
        return {"anomaly_id": None}
    row = rows[0]
    return {"anomaly_id": row["anomaly_id"], "driver_number": row["driver_number"],
            "lap_number": row["lap_number"], "explanation": row["explanation"]}


def key_takeaways(conn: psycopg.Connection, session_key: int, persona: str) -> dict[str, Any] | None:
    """The Takeaways response for a persona; None for an unknown session."""
    ctx = load_context(conn, session_key)
    if ctx is None:
        return None
    results = reads.session_results(conn, session_key)
    statuses = {r["driver_number"]: r["status"] for r in results}
    times, total_laps, moments = _story_parts(ctx, results)
    lap1 = rs.running_order(times, ctx.stints, 1, statuses, rs.unfinished_laps(ctx.laps)) if total_laps else []

    fastest = rs.fastest_lap(ctx.laps, total_laps) if total_laps else None
    tyre = None
    if fastest is not None:
        roster = {d["driver_number"]: d for d in reads.drivers(conn, session_key)}
        info = roster.get(fastest["driver_number"]) or {}
        fastest = {**fastest, "acronym": info.get("name_acronym"), "full_name": info.get("full_name")}
        tyre = rs.tyre_on_lap(ctx.stints, fastest["driver_number"], fastest["lap"])

    summed_gap = None
    first = next((r for r in results if r["position"] == 1), None)
    second = next((r for r in results if r["position"] == 2), None)
    if first is not None and second is not None:
        a, b = times.get(first["driver_number"], []), times.get(second["driver_number"], [])
        if a and len(a) == len(b):
            summed_gap = round(sum(b) - sum(a), 3)

    items = takeaways_mod.takeaways(
        persona, results=results, lap1_order=lap1, periods=derive_race_periods(ctx.race_control, ctx.session["year"]),
        story=moments, fastest=fastest, tyre_at_fastest=tyre,
        strongest_anomaly=_strongest_anomaly(conn, session_key) if persona == "engineer" else None,
        summed_gap_s=summed_gap)
    return {"session_key": session_key, "persona": persona, "items": items}
