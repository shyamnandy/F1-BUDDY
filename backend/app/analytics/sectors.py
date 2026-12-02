"""Sector bests, medians and top speeds per driver (Phase 8 design §5.4); feeds the Fan Overview heat map.

Timing only: telemetry-based clean laps belong to the lap-analysis views. Pure functions, no database access.
"""

from __future__ import annotations

from collections import defaultdict
from statistics import median
from typing import Any

from app.analytics.race_periods import RacePeriod

SECTOR_KEYS = ("duration_sector_1", "duration_sector_2", "duration_sector_3")


def racing_laps(laps: list[dict[str, Any]], pit_in: set[tuple[int, int]],
                period_laps: list[tuple[int, int]]) -> list[dict[str, Any]]:
    """Laps fit to compare sectors: not lap 1, not a pit out- or in-lap, not inside a Safety Car, VSC or red flag."""
    def neutralised(n: int) -> bool:
        return any(start <= n <= end for start, end in period_laps)

    return [lap for lap in laps
            if lap["lap_number"] > 1 and not lap.get("is_pit_out_lap")
            and (lap["driver_number"], lap["lap_number"]) not in pit_in and not neutralised(lap["lap_number"])]


def sector_summary(laps: list[dict[str, Any]], all_laps: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Per driver: laps used, best and median of each sector, and top speed (over `all_laps`, default `laps`);
    plus the field's best of each sector. Keys of `drivers` are driver numbers."""
    by_driver: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for lap in laps:
        by_driver[lap["driver_number"]].append(lap)
    speeds: dict[int, int] = {}
    for lap in laps if all_laps is None else all_laps:
        speed = lap.get("st_speed")
        if speed is not None and speed > speeds.get(lap["driver_number"], -1):
            speeds[lap["driver_number"]] = speed

    drivers: dict[int, dict[str, Any]] = {}
    for number in set(by_driver) | set(speeds):
        rows = by_driver.get(number, [])
        values = [[r[key] for r in rows if r.get(key) is not None] for key in SECTOR_KEYS]
        drivers[number] = {"laps_used": len(rows),
                           "best": [min(v) if v else None for v in values],
                           "median": [round(median(v), 3) if v else None for v in values],
                           "top_speed_kmh": speeds.get(number)}

    field_best = []
    for i in range(3):
        candidates = [(d["best"][i], n) for n, d in drivers.items() if d["best"][i] is not None]
        if candidates:
            time_s, number = min(candidates)
            field_best.append({"sector": i + 1, "time_s": time_s, "driver_number": number})
    return {"drivers": drivers, "field_best": field_best}


def race_sector_summary(laps: list[dict[str, Any]], pits: list[dict[str, Any]], periods: list[RacePeriod],
                        total_laps: int) -> dict[str, Any]:
    """The race's sector summary: racing laps only (see racing_laps), top speeds over every lap."""
    period_laps = [(p.start_lap, total_laps if p.end_lap is None else p.end_lap)
                   for p in periods if p.start_lap is not None]
    pit_in = {(p["driver_number"], p["lap_number"]) for p in pits}
    return sector_summary(racing_laps(laps, pit_in, period_laps), laps)
