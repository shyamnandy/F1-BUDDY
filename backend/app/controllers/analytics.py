"""Analytics endpoints (spec §12): lap analysis, driver comparison, race events."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request

from app.analytics.comparison import MODES, compare, select_laps
from app.analytics.cutoff import cut_session
from app.analytics.lap_report import lap_report
from app.analytics.race_events import race_events
from app.schemas.analytics import Comparison, LapAnalysis, RaceEvents
from app.services.analytics_service import SessionContext, classify, lap_input, load_context, store_race_periods
from app.utils.errors import invalid, not_found

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


def _context(conn, session_key: int, drivers: tuple[int, ...] = ()) -> SessionContext:
    ctx = load_context(conn, session_key)
    if ctx is None:
        raise not_found(f"Session {session_key} is not in the database.")
    for driver in drivers:
        if driver not in ctx.drivers:
            raise not_found(f"Driver {driver} isn't in session {session_key}.")
    return ctx


@router.get("/lap-analysis", response_model=LapAnalysis)
def lap_analysis(request: Request, session_key: int, driver_number: int = Query(ge=0, le=99),
                 lap_number: int = Query(ge=1, le=200)):
    with request.app.state.pool.connection() as conn:
        ctx = _context(conn, session_key, (driver_number,))
        classes, _, _ = classify(conn, ctx, [driver_number])
        try:
            lap = lap_input(conn, ctx, driver_number, lap_number, classes)
        except LookupError as exc:
            raise not_found(str(exc)) from None
        except ValueError as exc:
            raise invalid(str(exc)) from None
    return lap_report(lap, classes, [s for s in ctx.stints if s["driver_number"] == driver_number], ctx.corners,
                      ctx.track_length)


@router.get("/driver-comparison", response_model=Comparison)
def driver_comparison(request: Request, session_key: int, driver_a: int = Query(ge=0, le=99),
                      driver_b: int = Query(ge=0, le=99), mode: str = "fastest_clean",
                      laps: str | None = Query(None, description="same_lap: a lap number; median_clean: a range like 20-40"),
                      up_to_lap: int | None = Query(None, ge=1, le=200,
                                                    description="live mode: pick laps only up to this one")):
    if mode not in MODES:
        raise invalid(f"mode must be one of {', '.join(MODES)}.")
    if up_to_lap is not None and laps:
        first = laps.strip().split("-")[0]
        if first.isdigit() and int(first) > up_to_lap:
            raise invalid(f"Lap {int(first)} hasn't been run yet.")
    with request.app.state.pool.connection() as conn:
        ctx = _context(conn, session_key, (driver_a, driver_b))
        if up_to_lap is not None:
            ctx = cut_session(ctx, up_to_lap)
        classes, periods, _ = classify(conn, ctx, [driver_a, driver_b])
        try:
            lap_a, lap_b, selection = select_laps([c for c in classes if c.driver_number == driver_a],
                                                  [c for c in classes if c.driver_number == driver_b], mode, laps)
            first = lap_input(conn, ctx, driver_a, lap_a, classes)
            second = lap_input(conn, ctx, driver_b, lap_b, classes)
        except LookupError as exc:
            raise not_found(str(exc)) from None
        except ValueError as exc:
            raise invalid(str(exc)) from None
    return compare(first, second, selection, periods, ctx.corners, ctx.track_length)


@router.get("/race-events", response_model=RaceEvents)
def race_events_endpoint(request: Request, session_key: int):
    with request.app.state.pool.connection() as conn:
        ctx = _context(conn, session_key)
        classes, periods, windows = classify(conn, ctx, list(ctx.drivers))
        store_race_periods(conn, session_key, periods)
    return {"session_key": session_key, "events": race_events(periods, classes, windows, ctx.pits)}
