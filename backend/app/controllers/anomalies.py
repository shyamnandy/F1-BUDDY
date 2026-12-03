"""Stored anomaly detection results (spec §10, §12). Reads only; detection runs via the CLI or the admin API."""

from __future__ import annotations

import uuid
from typing import Literal

from fastapi import APIRouter, Query, Request
from psycopg.rows import dict_row

from app.anomaly_detection.methods import ANOMALY_TYPES, METHOD_VERSION
from app.repositories import anomalies as repo
from app.schemas.anomalies import Anomaly, AnomalyList
from app.utils.errors import invalid, not_found

router = APIRouter(prefix="/api/anomalies", tags=["anomalies"])
SEVERITIES = ("low", "medium", "high")


def _item(row: dict, with_segment: bool) -> Anomaly:
    context = row["context"] if with_segment else {k: v for k, v in row["context"].items() if k != "segment"}
    return Anomaly(**{**row, "context": context, "acronym": row.get("name_acronym")})


@router.get("", response_model=AnomalyList)
def list_anomalies(request: Request, session_key: int, driver_number: int | None = Query(None, ge=0, le=99),
                   lap_number: int | None = Query(None, ge=1, le=200),
                   anomaly_type: list[str] = Query(default=[], description=", ".join(ANOMALY_TYPES)),
                   severity: list[str] = Query(default=[], description="low, medium, high"),
                   order: Literal["time", "severity"] = "time", limit: int = Query(50, ge=1, le=200),
                   offset: int = Query(0, ge=0),
                   up_to_lap: int | None = Query(None, ge=1, le=200, description="live mode: laps up to this one")):
    unknown = [t for t in anomaly_type if t not in ANOMALY_TYPES] + [s for s in severity if s not in SEVERITIES]
    if unknown:
        raise invalid(f"Unknown filter value(s): {', '.join(unknown)}.",
                      {"anomaly_type": list(ANOMALY_TYPES), "severity": list(SEVERITIES)})
    with request.app.state.pool.connection() as conn:
        if conn.execute("SELECT 1 FROM sessions WHERE session_key = %s", (session_key,)).fetchone() is None:
            raise not_found(f"Session {session_key} is not in the database.")
        latest, completed = repo.runs(conn, session_key, METHOD_VERSION)
        total, rows = repo.list_anomalies(conn, session_key, METHOD_VERSION, driver_number=driver_number,
                                          lap_number=lap_number, types=anomaly_type, severities=severity, order=order,
                                          limit=limit, offset=offset, up_to_lap=up_to_lap)
    return AnomalyList(session_key=session_key, method_version=METHOD_VERSION, latest_run=latest,
                       last_completed_run=completed, total=total, limit=limit, offset=offset,
                       items=[_item(r, with_segment=False) for r in rows])


@router.get("/{anomaly_id}", response_model=Anomaly)
def get_anomaly(request: Request, anomaly_id: uuid.UUID):
    with request.app.state.pool.connection() as conn:
        row = conn.cursor(row_factory=dict_row).execute(
            "SELECT a.*, d.name_acronym FROM anomalies a LEFT JOIN session_drivers d "
            "ON d.session_key = a.session_key AND d.driver_number = a.driver_number WHERE a.anomaly_id = %s",
            (anomaly_id,)).fetchone()
    if row is None:
        raise not_found(f"Anomaly {anomaly_id} doesn't exist (results are replaced when detection runs again).")
    return _item(row, with_segment=True)
