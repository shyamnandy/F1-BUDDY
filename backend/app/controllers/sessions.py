"""Sessions, drivers and laps (spec §12)."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request

from app.repositories import reads
from app.schemas.analytics import ClassifiedLap
from app.schemas.api import Driver, SessionDetail, SessionList
from app.services.analytics_service import classify, load_context
from app.utils.errors import not_found

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.get("", response_model=SessionList)
def list_sessions(request: Request, limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0)):
    with request.app.state.pool.connection() as conn:
        items, total = reads.list_sessions(conn, limit, offset)
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/{session_key}", response_model=SessionDetail)
def get_session(request: Request, session_key: int):
    with request.app.state.pool.connection() as conn:
        detail = reads.session_detail(conn, session_key)
    if detail is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return detail


@router.get("/{session_key}/drivers", response_model=list[Driver])
def get_drivers(request: Request, session_key: int):
    with request.app.state.pool.connection() as conn:
        if not reads.session_exists(conn, session_key):
            raise not_found(f"Session {session_key} is not in the database.")
        return reads.drivers(conn, session_key)


@router.get("/{session_key}/laps", response_model=list[ClassifiedLap])
def get_laps(request: Request, session_key: int, driver_number: int | None = Query(None, ge=0, le=99),
             clean_only: bool = False):
    """Every lap with its clean-lap classification (spec §9.3): excluded laps carry their reasons."""
    with request.app.state.pool.connection() as conn:
        ctx = load_context(conn, session_key)
        if ctx is None:
            raise not_found(f"Session {session_key} is not in the database.")
        drivers = [driver_number] if driver_number is not None else sorted({l["driver_number"] for l in ctx.laps})
        classes, _, _ = classify(conn, ctx, drivers)
    by_key = {(c.driver_number, c.lap_number): c for c in classes}
    result = []
    for lap in ctx.laps:
        c = by_key.get((lap["driver_number"], lap["lap_number"]))
        if c is None or (clean_only and not c.clean):
            continue
        check = c.completeness
        result.append({**lap, "clean": c.clean, "reasons": c.reasons, "flags": c.flags,
                       "valid_samples": check.valid_samples if check else None, "max_gap_s": check.max_gap if check else None})
    return result
