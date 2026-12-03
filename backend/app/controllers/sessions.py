"""Sessions, drivers and laps (spec §12)."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Query, Request

from app.analytics.race_periods import derive_race_periods
from app.repositories import reads
from app.schemas.analytics import ClassifiedLap
from app.schemas.ai import Persona
from app.schemas.api import (
    Driver,
    Pace,
    RaceProgress,
    RaceState,
    RaceStory,
    Sectors,
    SessionDetail,
    SessionList,
    SessionResult,
    Takeaways,
)
from app.services.analytics_service import classify, load_context
from app.services.race_state_service import key_takeaways, pace, race_progress, race_state, sectors, story
from app.utils.errors import invalid, not_found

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
        periods = derive_race_periods(reads.race_control_messages(conn, session_key), detail["year"])
    detail["periods"] = [{"period_type": p.period_type, "start_lap": p.start_lap, "end_lap": p.end_lap}
                         for p in periods]
    return detail


@router.get("/{session_key}/state", response_model=RaceState)
def get_state(request: Request, session_key: int, lap: int | None = Query(None, ge=1),
              at: datetime | None = Query(None, description="a replay-clock instant, resolved to the leader's lap")):
    """The race at the end of a lap, or at a replay-clock instant; the last lap by default."""
    if at is not None and at.tzinfo is None:
        raise invalid("Timestamps need a timezone (e.g. a trailing Z).")
    with request.app.state.pool.connection() as conn:
        try:
            state = race_state(conn, session_key, lap=lap, at=at)
        except ValueError as exc:
            raise invalid(str(exc)) from exc
    if state is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return state


@router.get("/{session_key}/race-progress", response_model=RaceProgress)
def get_race_progress(request: Request, session_key: int):
    """Lap-by-lap positions and gaps and the tyre stints of every car."""
    with request.app.state.pool.connection() as conn:
        progress = race_progress(conn, session_key)
    if progress is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return progress


UP_TO_LAP = Query(None, ge=1, le=200, description="live mode: count only laps up to this one")


@router.get("/{session_key}/sectors", response_model=Sectors)
def get_sectors(request: Request, session_key: int, up_to_lap: int | None = UP_TO_LAP):
    """Each driver's best and median sectors and top speed, plus the field's best sectors."""
    with request.app.state.pool.connection() as conn:
        summary = sectors(conn, session_key, up_to_lap)
    if summary is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return summary


@router.get("/{session_key}/pace", response_model=Pace)
def get_pace(request: Request, session_key: int, up_to_lap: int | None = UP_TO_LAP):
    """Each driver's clean-lap pace, consistency, rank and per-stint degradation."""
    with request.app.state.pool.connection() as conn:
        result = pace(conn, session_key, up_to_lap=up_to_lap)
    if result is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return result


@router.get("/{session_key}/story", response_model=RaceStory)
def get_story(request: Request, session_key: int):
    """The race's moments in lap order: start, Safety Cars, retirements, penalties, fastest lap, finish."""
    with request.app.state.pool.connection() as conn:
        result = story(conn, session_key)
    if result is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return result


@router.get("/{session_key}/takeaways", response_model=Takeaways)
def get_takeaways(request: Request, session_key: int, persona: Persona = "fan"):
    """Deterministic key takeaways, each linked to its evidence; fan sentences by default."""
    with request.app.state.pool.connection() as conn:
        result = key_takeaways(conn, session_key, persona)
    if result is None:
        raise not_found(f"Session {session_key} is not in the database.")
    return result


@router.get("/{session_key}/drivers", response_model=list[Driver])
def get_drivers(request: Request, session_key: int):
    with request.app.state.pool.connection() as conn:
        if not reads.session_exists(conn, session_key):
            raise not_found(f"Session {session_key} is not in the database.")
        return reads.drivers(conn, session_key)


@router.get("/{session_key}/results", response_model=list[SessionResult])
def get_results(request: Request, session_key: int):
    """The official classification, penalties included; an empty list until OpenF1 publishes it."""
    with request.app.state.pool.connection() as conn:
        if not reads.session_exists(conn, session_key):
            raise not_found(f"Session {session_key} is not in the database.")
        return reads.session_results(conn, session_key)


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
