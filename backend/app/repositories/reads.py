"""Read queries for the API (spec §8.4): always bounded by session, driver and a lap or a short window."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta
from typing import Any

import psycopg
from psycopg.rows import dict_row

SESSION_COLUMNS = ("session_key, session_name, session_type, year, location, country_name, circuit_short_name, "
                   "date_start, date_end")


def _rows(conn: psycopg.Connection, query: str, params: Any = None) -> list[dict[str, Any]]:
    return conn.cursor(row_factory=dict_row).execute(query, params).fetchall()


def list_sessions(conn: psycopg.Connection, limit: int, offset: int) -> tuple[list[dict[str, Any]], int]:
    items = _rows(conn, f"SELECT {SESSION_COLUMNS} FROM sessions ORDER BY date_start DESC NULLS LAST, session_key DESC "
                        "LIMIT %s OFFSET %s", (limit, offset))
    total = conn.execute("SELECT count(*) FROM sessions").fetchone()[0]
    return items, total


def session_detail(conn: psycopg.Connection, session_key: int) -> dict[str, Any] | None:
    rows = _rows(conn, f"SELECT {SESSION_COLUMNS}, "
                       " (SELECT max(lap_number) FROM laps l WHERE l.session_key = s.session_key) AS laps, "
                       " (SELECT count(*) FROM session_drivers d WHERE d.session_key = s.session_key) AS drivers, "
                       " (SELECT count(*) FROM race_periods p WHERE p.session_key = s.session_key) AS race_periods "
                       "FROM sessions s WHERE session_key = %s", (session_key,))
    if not rows:
        return None
    detail = rows[0]
    samples, first, last = conn.execute(
        "SELECT count(*), min(date), max(date) FROM telemetry WHERE session_key = %s", (session_key,)).fetchone()
    detail.update(telemetry_samples=samples, telemetry_from=first, telemetry_to=last)
    return detail


def session_exists(conn: psycopg.Connection, session_key: int) -> bool:
    return conn.execute("SELECT 1 FROM sessions WHERE session_key = %s", (session_key,)).fetchone() is not None


def drivers(conn: psycopg.Connection, session_key: int) -> list[dict[str, Any]]:
    return _rows(conn, "SELECT driver_number, name_acronym, full_name, broadcast_name, team_name, team_colour, headshot_url "
                       "FROM session_drivers WHERE session_key = %s ORDER BY driver_number", (session_key,))


def laps(conn: psycopg.Connection, session_key: int, driver_number: int | None) -> list[dict[str, Any]]:
    return _rows(conn, "SELECT driver_number, lap_number, date_start, lap_duration, duration_sector_1, duration_sector_2, "
                       "duration_sector_3, i1_speed, i2_speed, st_speed, is_pit_out_lap FROM laps "
                       "WHERE session_key = %s AND (%s::smallint IS NULL OR driver_number = %s) "
                       "ORDER BY driver_number, lap_number", (session_key, driver_number, driver_number))


def lap_window(conn: psycopg.Connection, session_key: int, driver_number: int,
               lap_number: int) -> tuple[datetime, datetime] | None:
    """[date_start(N), date_start(N+1)); for the final lap, date_start + lap_duration (spec §9.1)."""
    row = conn.execute(
        "SELECT l.date_start, l.lap_duration, n.date_start FROM laps l "
        "LEFT JOIN laps n ON n.session_key = l.session_key AND n.driver_number = l.driver_number "
        " AND n.lap_number = l.lap_number + 1 "
        "WHERE l.session_key = %s AND l.driver_number = %s AND l.lap_number = %s",
        (session_key, driver_number, lap_number)).fetchone()
    if row is None or row[0] is None:
        return None
    start, duration, next_start = row
    if next_start is not None:
        return start, next_start
    if duration is not None:
        return start, start + timedelta(seconds=duration)
    return None


def telemetry(conn: psycopg.Connection, session_key: int, driver_number: int, start: datetime,
              end: datetime) -> list[dict[str, Any]]:
    return _rows(conn, "SELECT date, speed, rpm, throttle, brake, n_gear, drs FROM telemetry "
                       "WHERE session_key = %s AND driver_number = %s AND date >= %s AND date < %s ORDER BY date",
                 (session_key, driver_number, start, end))


def replay_status(conn: psycopg.Connection, telemetry_topic: str) -> dict[str, Any]:
    producer = _rows(conn, "SELECT state, active_replay_id, extract(epoch FROM now() - last_heartbeat) AS age_s "
                           "FROM producer_status ORDER BY last_heartbeat DESC LIMIT 1")
    consumer = _rows(conn, "SELECT broker_connected, processed_total, failed_total, partition_lag AS lag, "
                           "extract(epoch FROM now() - last_poll) AS age_s FROM consumer_status "
                           "ORDER BY last_poll DESC NULLS LAST LIMIT 1")
    run = _rows(conn, "SELECT replay_id, session_key, status, mode, requested_speed, effective_speed, drivers, range_start, "
                      "range_end, events_published, error, created_at, started_at, finished_at FROM producer_runs "
                      "ORDER BY created_at DESC LIMIT 1")
    status: dict[str, Any] = {"producer": producer[0] if producer else None, "consumer": consumer[0] if consumer else None,
                              "run": run[0] if run else None, "checkpoint": None, "progress": None, "replay_clock": None}
    if run:
        replay_id: uuid.UUID = run[0]["replay_id"]
        checkpoint = _rows(conn, "SELECT phase, window_end, windows_completed, events_published FROM replay_checkpoints "
                                 "WHERE replay_id = %s", (replay_id,))
        status["checkpoint"] = checkpoint[0] if checkpoint else None
        totals = _rows(conn, "SELECT coalesce(sum(processed), 0) AS processed, coalesce(sum(inserted), 0) AS inserted, "
                             "coalesce(sum(duplicates), 0) AS duplicates, coalesce(sum(placeholders), 0) AS placeholders, "
                             "count(*) AS rows FROM replay_progress WHERE replay_id = %s", (replay_id,))[0]
        status["progress"] = totals if totals.pop("rows") else None
        # The replay clock: the slowest telemetry partition, so charts never run ahead of stored data (spec §7.4).
        status["replay_clock"] = conn.execute(
            "SELECT min(latest_source_timestamp) FROM replay_progress WHERE replay_id = %s AND topic = %s",
            (replay_id, telemetry_topic)).fetchone()[0]
    return status
