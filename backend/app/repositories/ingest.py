"""Bulk, idempotent writes of validated events (spec §6.4, §8.2). Raw SQL, no ORM.

Telemetry and race control are keyed by event_id and inserted with ON CONFLICT DO NOTHING.
Reference rows are upserted on their natural keys; unchanged rows are left alone, so a replay
of the same session writes nothing. Each writer returns the keys it newly inserted.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

import psycopg

from app.schemas.events import Event


@dataclass(frozen=True)
class TableSpec:
    table: str
    columns: tuple[tuple[str, str], ...]  # (column, Postgres type)
    key: tuple[str, ...]
    upsert: bool  # False: ON CONFLICT DO NOTHING

    def key_index(self) -> list[int]:
        names = [name for name, _ in self.columns]
        return [names.index(k) for k in self.key]


SPECS: dict[str, TableSpec] = {
    "car_data": TableSpec("telemetry", (
        ("event_id", "uuid"), ("session_key", "int"), ("driver_number", "smallint"), ("date", "timestamptz"),
        ("speed", "smallint"), ("rpm", "smallint"), ("throttle", "smallint"), ("brake", "smallint"),
        ("n_gear", "smallint"), ("drs", "smallint"), ("replay_id", "uuid"), ("ingested_at", "timestamptz")),
        ("event_id",), upsert=False),
    "session": TableSpec("sessions", (
        ("session_key", "int"), ("meeting_key", "int"), ("session_name", "text"), ("session_type", "text"),
        ("date_start", "timestamptz"), ("date_end", "timestamptz"), ("year", "smallint"), ("location", "text"),
        ("country_name", "text"), ("circuit_key", "int"), ("circuit_short_name", "text"), ("gmt_offset", "text")),
        ("session_key",), upsert=True),
    "driver": TableSpec("session_drivers", (
        ("session_key", "int"), ("driver_number", "smallint"), ("name_acronym", "text"), ("full_name", "text"),
        ("broadcast_name", "text"), ("first_name", "text"), ("last_name", "text"), ("team_name", "text"),
        ("team_colour", "text"), ("headshot_url", "text")),
        ("session_key", "driver_number"), upsert=True),
    "lap": TableSpec("laps", (
        ("session_key", "int"), ("driver_number", "smallint"), ("lap_number", "smallint"), ("date_start", "timestamptz"),
        ("lap_duration", "float8"), ("duration_sector_1", "float8"), ("duration_sector_2", "float8"),
        ("duration_sector_3", "float8"), ("i1_speed", "smallint"), ("i2_speed", "smallint"), ("st_speed", "smallint"),
        ("is_pit_out_lap", "bool")),
        ("session_key", "driver_number", "lap_number"), upsert=True),
    "stint": TableSpec("stints", (
        ("session_key", "int"), ("driver_number", "smallint"), ("stint_number", "smallint"), ("compound", "text"),
        ("lap_start", "smallint"), ("lap_end", "smallint"), ("tyre_age_at_start", "smallint")),
        ("session_key", "driver_number", "stint_number"), upsert=True),
    "pit": TableSpec("pit_stops", (
        ("session_key", "int"), ("driver_number", "smallint"), ("date", "timestamptz"), ("lap_number", "smallint"),
        ("lane_duration", "float8"), ("stop_duration", "float8"), ("is_stop", "bool")),
        ("session_key", "driver_number", "date"), upsert=True),
    "race_control": TableSpec("race_control_messages", (
        ("event_id", "uuid"), ("session_key", "int"), ("date", "timestamptz"), ("lap_number", "smallint"),
        ("category", "text"), ("flag", "text"), ("scope", "text"), ("sector", "smallint"),
        ("driver_number", "smallint"), ("message", "text")),
        ("event_id",), upsert=False),
    "weather": TableSpec("weather", (
        ("session_key", "int"), ("date", "timestamptz"), ("air_temperature", "float8"),
        ("track_temperature", "float8"), ("humidity", "float8"), ("pressure", "float8"), ("rainfall", "smallint"),
        ("wind_direction", "smallint"), ("wind_speed", "float8")),
        ("session_key", "date"), upsert=True),
    "session_result": TableSpec("session_results", (
        ("session_key", "int"), ("driver_number", "smallint"), ("position", "smallint"), ("number_of_laps", "smallint"),
        ("points", "real"), ("dnf", "bool"), ("dns", "bool"), ("dsq", "bool"), ("duration_s", "float8"),
        ("gap_to_leader_s", "float8"), ("gap_to_leader", "text")),
        ("session_key", "driver_number"), upsert=True),
}

# Event types whose rows reference session_drivers (and so may need a parent stub).
DRIVER_CHILD_TYPES = ("car_data", "lap", "stint", "pit", "session_result")


def _number(value: Any) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def row_for(event: Event) -> tuple[Any, ...]:
    payload = event.payload.model_dump()
    values = []
    for column, _ in SPECS[event.event_type].columns:
        if column in ("event_id", "replay_id", "ingested_at"):
            values.append(getattr(event, column))
        elif column in ("duration_s", "gap_to_leader_s"):  # numeric only; other shapes go to gap_to_leader
            values.append(_number(payload.get(column.removesuffix("_s"))))
        elif column == "gap_to_leader":
            raw = payload.get("gap_to_leader")
            values.append(None if raw is None or _number(raw) is not None
                          else raw if isinstance(raw, str) else json.dumps(raw))
        elif column == "is_stop":
            # A recorded stationary time means a real stop; otherwise analytics decides later (pit-lane passes).
            values.append(True if payload.get("stop_duration") is not None else None)
        else:
            values.append(payload.get(column))
    return tuple(values)


def identity(event_type: str, row: tuple[Any, ...]) -> tuple[Any, ...]:
    """The row's key as Postgres returns it (timestamps as aware datetimes)."""
    spec = SPECS[event_type]
    types = dict(spec.columns)
    key = []
    for name, index in zip(spec.key, spec.key_index()):
        value = row[index]
        if types[name] == "timestamptz" and isinstance(value, str):
            value = datetime.fromisoformat(value).astimezone(timezone.utc)
        key.append(value)
    return tuple(key)


def write(conn: psycopg.Connection, event_type: str, rows: list[tuple[Any, ...]]) -> set[tuple[Any, ...]]:
    """Insert or upsert `rows` (unique keys) into the event type's table; return the keys newly inserted."""
    if not rows:
        return set()
    spec = SPECS[event_type]
    names = [name for name, _ in spec.columns]
    arrays = ", ".join(f"%s::{pg_type}[]" for _, pg_type in spec.columns)
    key = ", ".join(spec.key)
    sql = f"INSERT INTO {spec.table} AS t ({', '.join(names)}) SELECT * FROM unnest({arrays})"
    if spec.upsert:
        others = [n for n in names if n not in spec.key]
        changed = f"({', '.join('t.' + n for n in others)}) IS DISTINCT FROM ({', '.join('EXCLUDED.' + n for n in others)})"
        sql += (f" ON CONFLICT ({key}) DO UPDATE SET {', '.join(f'{n} = EXCLUDED.{n}' for n in others)}"
                f" WHERE {changed} RETURNING {key}, (xmax = 0) AS inserted")
    else:
        sql += f" ON CONFLICT ({key}) DO NOTHING RETURNING {key}"
    columns = [list(column) for column in zip(*rows)]
    returned = conn.execute(sql, columns).fetchall()
    if spec.upsert:
        return {tuple(r[:-1]) for r in returned if r[-1]}  # xmax = 0: inserted, not updated
    return {tuple(r) for r in returned}


def ensure_sessions(conn: psycopg.Connection, session_keys: set[int]) -> None:
    if session_keys:
        conn.execute("INSERT INTO sessions (session_key) SELECT unnest(%s::int[]) ON CONFLICT DO NOTHING",
                     (sorted(session_keys),))


def ensure_drivers(conn: psycopg.Connection, pairs: set[tuple[int, int]]) -> None:
    if pairs:
        ordered = sorted(pairs)
        conn.execute("INSERT INTO session_drivers (session_key, driver_number) "
                     "SELECT * FROM unnest(%s::int[], %s::smallint[]) ON CONFLICT DO NOTHING",
                     ([p[0] for p in ordered], [p[1] for p in ordered]))


def add_progress(conn: psycopg.Connection, groups: dict[tuple[Any, str, int], dict[str, Any]]) -> None:
    rows = [(replay_id, topic, partition, g["latest"], g["processed"], g["inserted"], g["duplicates"], g["placeholders"])
            for (replay_id, topic, partition), g in groups.items()]
    if not rows:
        return
    with conn.cursor() as cur:
        cur.executemany(
            "INSERT INTO replay_progress AS p (replay_id, topic, kafka_partition, latest_source_timestamp, processed, "
            "inserted, duplicates, placeholders) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) "
            "ON CONFLICT (replay_id, topic, kafka_partition) DO UPDATE SET "
            "latest_source_timestamp = GREATEST(p.latest_source_timestamp, EXCLUDED.latest_source_timestamp), "
            "processed = p.processed + EXCLUDED.processed, inserted = p.inserted + EXCLUDED.inserted, "
            "duplicates = p.duplicates + EXCLUDED.duplicates, placeholders = p.placeholders + EXCLUDED.placeholders, "
            "updated_at = now()", rows)
