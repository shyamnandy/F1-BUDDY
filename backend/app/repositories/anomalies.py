"""anomaly_runs and anomalies (spec §8, §10). Plain SQL; callers own the transaction (a pool block)."""

from __future__ import annotations

import uuid
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

STALE_MINUTES = 30  # a run still RUNNING after this was interrupted (its process stopped)

COLUMNS = ("anomaly_id", "detection_run_id", "session_key", "driver_number", "lap_number", "start_date", "end_date",
           "start_distance_m", "end_distance_m", "anomaly_type", "observed_value", "baseline_value", "robust_z",
           "severity", "method", "method_version", "context", "explanation")
RUN_COLUMNS = "detection_run_id, session_key, method_version, status, started_at, finished_at, error, summary"
SEVERITY_RANK = "CASE a.severity WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END"
ORDERS = {"time": "a.start_date, a.driver_number, a.anomaly_type",
          "severity": f"{SEVERITY_RANK} DESC, abs(a.robust_z) DESC, a.start_date"}


class RunNotRunning(Exception):
    """The run was marked FAILED (interrupted) while it was still working, so its results are not stored."""


def insert_run(conn: psycopg.Connection, run_id: uuid.UUID, session_key: int, method_version: str) -> None:
    """Marks runs left RUNNING for 30 minutes as interrupted, then records this one as RUNNING.
    Raises psycopg.errors.UniqueViolation if another run for the session is still RUNNING."""
    conn.execute("UPDATE anomaly_runs SET status = 'FAILED', finished_at = now(), "
                 "error = 'interrupted: still RUNNING after ' || %s || ' minutes' "
                 "WHERE session_key = %s AND status = 'RUNNING' AND started_at < now() - make_interval(mins => %s)",
                 (str(STALE_MINUTES), session_key, STALE_MINUTES))
    conn.execute("INSERT INTO anomaly_runs (detection_run_id, session_key, method_version, status) "
                 "VALUES (%s, %s, %s, 'RUNNING')", (run_id, session_key, method_version))


def complete_run(conn: psycopg.Connection, run_id: uuid.UUID, session_key: int, method_version: str,
                 rows: list[dict[str, Any]], summary: dict[str, Any]) -> None:
    """Replaces the session's results for this method version with the run's, and marks it COMPLETED.
    Call inside one transaction, so readers see the old results or the new, never a mix."""
    done = conn.execute("UPDATE anomaly_runs SET status = 'COMPLETED', finished_at = now(), summary = %s "
                        "WHERE detection_run_id = %s AND status = 'RUNNING'", (Jsonb(summary), run_id))
    if done.rowcount != 1:
        raise RunNotRunning(f"run {run_id} is no longer RUNNING")
    conn.execute("DELETE FROM anomalies WHERE session_key = %s AND method_version = %s", (session_key, method_version))
    with conn.cursor() as cur:
        cur.executemany(f"INSERT INTO anomalies ({', '.join(COLUMNS)}) VALUES ({', '.join(['%s'] * len(COLUMNS))})",
                        [tuple(Jsonb(r["context"]) if c == "context" else run_id if c == "detection_run_id" else r[c]
                               for c in COLUMNS) for r in rows])


def fail_run(conn: psycopg.Connection, run_id: uuid.UUID, error: str) -> None:
    conn.execute("UPDATE anomaly_runs SET status = 'FAILED', finished_at = now(), error = %s "
                 "WHERE detection_run_id = %s AND status = 'RUNNING'", (error, run_id))


def runs(conn: psycopg.Connection, session_key: int, method_version: str) -> tuple[dict | None, dict | None]:
    """(latest run in any state, latest completed run) for the session and method version."""
    cur = conn.cursor(row_factory=dict_row)
    base = f"SELECT {RUN_COLUMNS} FROM anomaly_runs WHERE session_key = %s AND method_version = %s"
    latest = cur.execute(base + " ORDER BY started_at DESC LIMIT 1", (session_key, method_version)).fetchone()
    completed = cur.execute(base + " AND status = 'COMPLETED' ORDER BY started_at DESC LIMIT 1",
                            (session_key, method_version)).fetchone()
    return latest, completed


def list_anomalies(conn: psycopg.Connection, session_key: int, method_version: str, *, driver_number: int | None,
                   lap_number: int | None, types: list[str], severities: list[str], order: str, limit: int,
                   offset: int, up_to_lap: int | None = None) -> tuple[int, list[dict[str, Any]]]:
    where = ["a.session_key = %(session)s", "a.method_version = %(version)s"]
    params: dict[str, Any] = {"session": session_key, "version": method_version, "limit": limit, "offset": offset}
    if driver_number is not None:
        where.append("a.driver_number = %(driver)s")
        params["driver"] = driver_number
    if lap_number is not None:
        where.append("a.lap_number = %(lap)s")
        params["lap"] = lap_number
    if up_to_lap is not None:
        where.append("a.lap_number <= %(up_to_lap)s")
        params["up_to_lap"] = up_to_lap
    if types:
        where.append("a.anomaly_type = ANY(%(types)s)")
        params["types"] = types
    if severities:
        where.append("a.severity = ANY(%(severities)s)")
        params["severities"] = severities
    condition = " AND ".join(where)
    cur = conn.cursor(row_factory=dict_row)
    total = cur.execute(f"SELECT count(*) AS n FROM anomalies a WHERE {condition}", params).fetchone()["n"]
    rows = cur.execute(
        f"SELECT a.*, d.name_acronym FROM anomalies a LEFT JOIN session_drivers d "
        f"ON d.session_key = a.session_key AND d.driver_number = a.driver_number "
        f"WHERE {condition} ORDER BY {ORDERS[order]}, a.anomaly_id LIMIT %(limit)s OFFSET %(offset)s", params).fetchall()
    return total, rows
