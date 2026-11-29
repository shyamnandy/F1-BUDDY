"""Loads what the analytics need (spec §8.4). Telemetry is read one lap at a time; whole-race questions
(lap completeness) are answered by SQL aggregates, so only a row per lap leaves the database."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.analytics.comparison import LapInput, lap_conditions
from app.analytics.corners import Corner
from app.analytics.laps import Completeness, LapClass, LapRow, classify_laps, completeness, lap_windows
from app.analytics.race_periods import RacePeriod, derive_race_periods
from app.repositories import reads


@dataclass
class SessionContext:
    session: dict[str, Any]
    laps: list[dict[str, Any]]
    pits: list[dict[str, Any]]
    race_control: list[dict[str, Any]]
    stints: list[dict[str, Any]]
    weather: list[dict[str, Any]]
    drivers: dict[int, dict[str, Any]]
    corners: list[Corner]
    track_length: float | None

    @property
    def session_key(self) -> int:
        return self.session["session_key"]

    def lap(self, driver: int, number: int) -> dict[str, Any] | None:
        return next((l for l in self.laps if l["driver_number"] == driver and l["lap_number"] == number), None)

    def lap_rows(self, drivers: list[int]) -> list[LapRow]:
        return [LapRow(l["driver_number"], l["lap_number"], l["date_start"], l["lap_duration"], l["is_pit_out_lap"])
                for l in self.laps if l["driver_number"] in drivers]

    def acronym(self, driver: int) -> str:
        return (self.drivers.get(driver) or {}).get("name_acronym") or str(driver)


def _rows(conn: psycopg.Connection, query: str, params: Any = None) -> list[dict[str, Any]]:
    return conn.cursor(row_factory=dict_row).execute(query, params).fetchall()


def load_context(conn: psycopg.Connection, session_key: int) -> SessionContext | None:
    sessions = _rows(conn, "SELECT session_key, meeting_key, circuit_key, year FROM sessions WHERE session_key = %s",
                     (session_key,))
    if not sessions:
        return None
    session = sessions[0]
    key = (session_key,)
    corner_rows = []
    if session["circuit_key"] is not None and session["year"] is not None:
        corner_rows = _rows(conn, "SELECT corner_number, letter, distance_m, track_length_m FROM circuit_corners "
                                  "WHERE circuit_key = %s AND year = %s ORDER BY distance_m",
                            (session["circuit_key"], session["year"]))
    return SessionContext(
        session=session,
        laps=_rows(conn, "SELECT driver_number, lap_number, date_start, lap_duration, duration_sector_1, duration_sector_2, "
                         "duration_sector_3, i1_speed, i2_speed, st_speed, is_pit_out_lap FROM laps "
                         "WHERE session_key = %s ORDER BY driver_number, lap_number", key),
        pits=_rows(conn, "SELECT driver_number, date, lap_number, lane_duration, stop_duration, is_stop FROM pit_stops "
                         "WHERE session_key = %s ORDER BY date", key),
        race_control=_rows(conn, "SELECT date, lap_number, category, flag, scope, sector, driver_number, message "
                                 "FROM race_control_messages WHERE session_key = %s ORDER BY date", key),
        stints=_rows(conn, "SELECT driver_number, stint_number, compound, lap_start, lap_end, tyre_age_at_start "
                           "FROM stints WHERE session_key = %s", key),
        weather=_rows(conn, "SELECT date, track_temperature, air_temperature FROM weather WHERE session_key = %s "
                            "ORDER BY date", key),
        drivers={d["driver_number"]: d for d in _rows(
            conn, "SELECT driver_number, name_acronym, team_name, team_colour FROM session_drivers WHERE session_key = %s", key)},
        corners=[Corner(r["corner_number"], r["letter"], r["distance_m"]) for r in corner_rows],
        track_length=corner_rows[0]["track_length_m"] if corner_rows else None,
    )


COMPLETENESS_SQL = """
WITH windows AS (
    SELECT * FROM unnest(%(drivers)s::smallint[], %(laps)s::smallint[], %(starts)s::timestamptz[], %(ends)s::timestamptz[])
        AS w(driver_number, lap_number, s, e)
), valid AS (
    SELECT w.driver_number, w.lap_number, t.date,
           lag(t.date) OVER (PARTITION BY w.driver_number, w.lap_number ORDER BY t.date) AS prev
    FROM windows w
    JOIN telemetry t ON t.session_key = %(session)s AND t.driver_number = w.driver_number AND t.date >= w.s AND t.date < w.e
    WHERE (t.brake IS NULL OR t.brake IN (0, 100)) AND (t.throttle IS NULL OR t.throttle BETWEEN 0 AND 100)
      AND (t.n_gear IS NULL OR t.n_gear BETWEEN 0 AND 8)
)
SELECT driver_number, lap_number, count(*), min(date), max(date), max(extract(epoch FROM date - prev))
FROM valid GROUP BY driver_number, lap_number
"""


def completeness_map(conn: psycopg.Connection, session_key: int,
                     windows: dict[tuple[int, int], tuple[datetime, datetime]]) -> dict[tuple[int, int], Completeness]:
    """Valid-sample counts and gaps per lap, placeholders excluded (spec §9.1). Laps with no samples are absent."""
    if not windows:
        return {}
    keys = sorted(windows)
    rows = conn.execute(COMPLETENESS_SQL, {
        "session": session_key, "drivers": [k[0] for k in keys], "laps": [k[1] for k in keys],
        "starts": [windows[k][0] for k in keys], "ends": [windows[k][1] for k in keys]}).fetchall()
    result = {}
    for driver, lap, count, first, last, gap in rows:
        start, end = windows[(driver, lap)]
        result[(driver, lap)] = completeness(count, first, last, float(gap) if gap is not None else None, start, end)
    return result


def classify(conn: psycopg.Connection, ctx: SessionContext, drivers: list[int]) -> tuple[
        list[LapClass], list[RacePeriod], dict[tuple[int, int], tuple[datetime, datetime]]]:
    rows = ctx.lap_rows(drivers)
    windows = lap_windows(rows)
    periods = derive_race_periods(ctx.race_control, ctx.session["year"])
    pit_in = {(p["driver_number"], p["lap_number"]) for p in ctx.pits if p["lap_number"] is not None}
    return classify_laps(rows, pit_in, periods, completeness_map(conn, ctx.session_key, windows)), periods, windows


def store_race_periods(conn: psycopg.Connection, session_key: int, periods: list[RacePeriod]) -> None:
    """race_periods is derived and recomputable: replace the session's rows."""
    with conn.transaction():
        conn.execute("DELETE FROM race_periods WHERE session_key = %s", (session_key,))
        with conn.cursor() as cur:
            cur.executemany("INSERT INTO race_periods (session_key, period_type, start_date, end_date, start_lap, end_lap) "
                            "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
                            [(session_key, p.period_type, p.start, p.end, p.start_lap, p.end_lap) for p in periods])


def lap_input(conn: psycopg.Connection, ctx: SessionContext, driver: int, lap_number: int,
              classes: list[LapClass]) -> LapInput:
    """Raises LookupError if the lap isn't in the database, ValueError if it can't be analysed."""
    lap = ctx.lap(driver, lap_number)
    if lap is None:
        raise LookupError(f"Lap {lap_number} of driver {driver} isn't in the database.")
    window = lap_windows(ctx.lap_rows([driver])).get((driver, lap_number))
    if window is None or lap["lap_duration"] is None:
        raise ValueError(f"Lap {lap_number} of {ctx.acronym(driver)} has no lap time, so it can't be analysed.")
    samples = reads.telemetry(conn, ctx.session_key, driver, *window)
    if not samples:
        raise ValueError(f"Lap {lap_number} of {ctx.acronym(driver)} has no telemetry in the database.")
    conditions = lap_conditions(lap_number, lap["date_start"], [s for s in ctx.stints if s["driver_number"] == driver],
                                ctx.weather)
    classification = next((c for c in classes if c.driver_number == driver and c.lap_number == lap_number), None)
    return LapInput(driver, ctx.acronym(driver), lap, samples, classification, conditions)
