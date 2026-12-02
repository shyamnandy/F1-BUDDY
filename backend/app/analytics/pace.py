"""Race pace from classified laps: per-driver clean-lap statistics, rank in the field and per-stint degradation.

Pure (no database access). Only clean laps count towards pace; every other lap is tallied by the reason it was left out.
"""

from __future__ import annotations

import statistics
from typing import Any

from app.analytics.laps import LapClass
from app.analytics.metrics import consistency, theil_sen_slope

MIN_RANKED_CLEAN_LAPS = 3


def _is_clean(c: LapClass) -> bool:
    return c.clean and c.lap_duration is not None


def _stint_pace(stint: dict[str, Any], clean: list[LapClass]) -> dict[str, Any]:
    start, end = stint.get("lap_start"), stint.get("lap_end")
    laps = [c for c in clean if start is not None and start <= c.lap_number <= (end if end is not None else 10**6)]
    times = [c.lap_duration for c in laps]
    slope = theil_sen_slope([c.lap_number for c in laps], times)
    return {"stint_number": stint.get("stint_number"), "compound": stint.get("compound"),
            "lap_start": start, "lap_end": end, "clean_laps": len(laps),
            "median_clean_s": round(statistics.median(times), 3) if times else None,
            "degradation_s_per_lap": round(slope, 3) if slope is not None else None}


def _driver_row(number: int, classes: list[LapClass], stints: list[dict[str, Any]]) -> dict[str, Any]:
    clean = sorted((c for c in classes if _is_clean(c)), key=lambda c: c.lap_number)
    times = [c.lap_duration for c in clean]
    excluded: dict[str, int] = {}
    for c in classes:
        if not _is_clean(c):
            for reason in dict.fromkeys(c.reasons):
                excluded[reason] = excluded.get(reason, 0) + 1
    best = min(clean, key=lambda c: c.lap_duration) if clean else None
    spread = consistency(times)
    mine = sorted((s for s in stints if s.get("driver_number") == number), key=lambda s: s.get("stint_number") or 0)
    return {"driver_number": number, "laps": len(classes), "clean_laps": len(clean),
            "excluded_laps": len(classes) - len(clean), "excluded": excluded,
            "best_clean_s": best.lap_duration if best else None, "best_clean_lap": best.lap_number if best else None,
            "median_clean_s": round(statistics.median(times), 3) if times else None,
            "std_s": spread["std_s"], "mad_s": spread["mad_s"], "rank": None, "behind_best_median_s": None,
            "stints": [_stint_pace(s, clean) for s in mine]}


def pace_table(classes: list[LapClass], stints: list[dict[str, Any]], order: list[int]) -> dict[str, Any]:
    """Every driver in `order`, then any others by number; rank by median clean lap (>= 3 clean laps);
    ties: best clean lap, then car number."""
    by_driver: dict[int, list[LapClass]] = {}
    for c in classes:
        by_driver.setdefault(c.driver_number, []).append(c)
    numbers = list(order) + sorted(d for d in by_driver if d not in set(order))
    rows = [_driver_row(n, by_driver.get(n, []), stints) for n in numbers]
    ranked = sorted((r for r in rows if r["clean_laps"] >= MIN_RANKED_CLEAN_LAPS),
                    key=lambda r: (r["median_clean_s"], r["best_clean_s"], r["driver_number"]))
    for position, row in enumerate(ranked, start=1):
        row["rank"] = position
        row["behind_best_median_s"] = round(row["median_clean_s"] - ranked[0]["median_clean_s"], 3)
    return {"total_laps": len(classes), "clean_laps": sum(r["clean_laps"] for r in rows), "ranked": len(ranked),
            "drivers": rows}
