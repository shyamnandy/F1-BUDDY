"""Cut a loaded session at lap N (live demo redesign §7.4): what the dashboard and the assistant may know while the
race is "still running". Pure; the full context is never changed."""

from __future__ import annotations

from dataclasses import replace
from datetime import datetime, timedelta
from typing import Any

from app.services.analytics_service import SessionContext


def _parse(value: Any) -> datetime:
    return value if isinstance(value, datetime) else datetime.fromisoformat(value)


def lap_end_time(ctx: SessionContext, lap: int) -> datetime | None:
    """When the leader finished lap `lap` (the moment the dashboard shows as "lap N"): the earliest
    date_start + lap_duration among the laps numbered `lap`. Cars behind finish their lap N later, by when the leader
    is already on lap N + 1, so anything after this moment belongs to the future. None if no such lap is timed."""
    ends = [_parse(l["date_start"]) + timedelta(seconds=float(l["lap_duration"])) for l in ctx.laps
            if l["lap_number"] == lap and l.get("date_start") is not None and l.get("lap_duration") is not None]
    return min(ends, default=None)


def cut_session(ctx: SessionContext, up_to_lap: int) -> SessionContext:
    """A new context holding only what was known at the end of lap `up_to_lap`. At or past the last lap the context
    itself is returned. Stints running at lap N are left open. Race control and weather are cut by time (the leader's end of lap N); with no timed lap N to
    cut by, none of them are kept."""
    last = max((l["lap_number"] for l in ctx.laps), default=0)
    if up_to_lap >= last:
        return ctx
    end = lap_end_time(ctx, up_to_lap)

    def before_end(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [r for r in rows if end is not None and r.get("date") is not None and _parse(r["date"]) <= end]

    # A stint still running at lap N is open (no lap_end), as the analytics read an unfinished stint.
    stints = [{**s, "lap_end": None if s.get("lap_end") is None or s["lap_end"] > up_to_lap else s["lap_end"]}
              for s in ctx.stints if s.get("lap_start") is not None and s["lap_start"] <= up_to_lap]
    return replace(
        ctx,
        laps=[l for l in ctx.laps if l["lap_number"] <= up_to_lap],
        pits=[p for p in ctx.pits if p.get("lap_number") is not None and p["lap_number"] <= up_to_lap],
        stints=stints,
        race_control=before_end(ctx.race_control),
        weather=before_end(ctx.weather),
    )
