"""Race-event analysis (spec §9.7): pace before vs after each Safety Car, VSC or red-flag period."""

from __future__ import annotations

import statistics
from datetime import datetime
from typing import Any

from app.analytics.laps import LapClass
from app.analytics.race_periods import RacePeriod

LAPS_EACH_SIDE = 3
NOTE = ("Pace before and after a neutralisation can also change because of tyres, fuel and strategy. "
        f"Only clean laps are used: {LAPS_EACH_SIDE} before the period, and {LAPS_EACH_SIDE} after it, skipping the restart lap.")


def _when(value: Any) -> datetime:
    return value if isinstance(value, datetime) else datetime.fromisoformat(value)


def _median(classes: list[LapClass]) -> float | None:
    return round(statistics.median(c.lap_duration for c in classes), 3) if classes else None


def race_events(periods: list[RacePeriod], classes: list[LapClass],
                windows: dict[tuple[int, int], tuple[datetime, datetime]], pits: list[dict[str, Any]],
                n: int = LAPS_EACH_SIDE) -> list[dict[str, Any]]:
    by_driver: dict[int, list[LapClass]] = {}
    for c in sorted(classes, key=lambda c: (c.driver_number, c.lap_number)):
        if (c.driver_number, c.lap_number) in windows:
            by_driver.setdefault(c.driver_number, []).append(c)

    events = []
    for period in periods:
        drivers = []
        for driver, laps in by_driver.items():
            clean = [c for c in laps if c.clean]
            before = [c for c in clean if windows[(driver, c.lap_number)][1] <= period.start][-n:]
            after: list[LapClass] = []
            if period.end is not None:
                later = [c for c in laps if windows[(driver, c.lap_number)][0] >= period.end]
                restart = later[0].lap_number if later else None
                after = [c for c in later if c.clean and c.lap_number != restart][:n]
            mb, ma = _median(before), _median(after)
            drivers.append({"driver_number": driver, "laps_before": [c.lap_number for c in before],
                            "laps_after": [c.lap_number for c in after], "median_before_s": mb, "median_after_s": ma,
                            "change_s": round(ma - mb, 3) if mb is not None and ma is not None else None})
        end = period.end or datetime.max.replace(tzinfo=period.start.tzinfo)
        stops = sorted((p for p in pits if period.start <= _when(p["date"]) <= end), key=lambda p: _when(p["date"]))
        events.append({
            "period_type": period.period_type, "start": period.start, "end": period.end,
            "start_lap": period.start_lap, "end_lap": period.end_lap, "drivers": drivers,
            "pit_stops": [{"driver_number": p["driver_number"], "lap_number": p.get("lap_number"), "date": _when(p["date"]),
                           "lane_duration": p.get("lane_duration"),
                           "is_stop": True if p.get("stop_duration") is not None else p.get("is_stop")} for p in stops],
            "note": NOTE,
        })
    return events
