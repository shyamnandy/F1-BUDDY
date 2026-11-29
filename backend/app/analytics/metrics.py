"""Metrics with units (spec §9.5): speed, braking, throttle, gear/RPM and lap performance."""

from __future__ import annotations

import itertools
import statistics
from typing import Any

import numpy as np

# Full throttle: 99 % or more. Observed distribution (local data, 2026-11-30): 100 -> 39.5 % of samples,
# 99 -> 3.8 %, 98 -> 0.15 %: a clear break below 99 (verification notes §4).
FULL_THROTTLE = 99.0
BRAKE_ON = 50.0
ONSET_SEARCH_M = 150.0
MIN_SPEED_SEARCH_M = 150.0


def full_throttle_share(throttle: np.ndarray) -> float | None:
    valid = throttle[~np.isnan(throttle)]
    return float(np.mean(valid >= FULL_THROTTLE)) if valid.size else None


def gear_usage(gears: np.ndarray) -> dict[str, float]:
    valid = gears[~np.isnan(gears)]
    if not valid.size:
        return {}
    values, counts = np.unique(valid.astype(int), return_counts=True)
    return {str(v): float(c / valid.size) for v, c in zip(values, counts)}


def rpm_by_gear(gears: np.ndarray, rpm: np.ndarray) -> dict[str, float]:
    ok = ~np.isnan(gears) & ~np.isnan(rpm)
    return {str(g): float(np.median(rpm[ok & (gears == g)])) for g in np.unique(gears[ok]).astype(int) if g > 0}


def consistency(times: list[float]) -> dict[str, Any]:
    if len(times) < 2:
        return {"laps": len(times), "std_s": None, "mad_s": None}
    middle = statistics.median(times)
    return {"laps": len(times), "std_s": round(statistics.stdev(times), 3),
            "mad_s": round(statistics.median(abs(t - middle) for t in times), 3)}


def theil_sen_slope(x: list[float], y: list[float]) -> float | None:
    """Median of pairwise slopes (s per lap): robust to an odd slow lap. Needs three laps or more."""
    if len(x) < 3:
        return None
    slopes = [(y2 - y1) / (x2 - x1) for (x1, y1), (x2, y2) in itertools.combinations(zip(x, y), 2) if x2 != x1]
    return float(statistics.median(slopes)) if slopes else None


def brake_onsets(brake: np.ndarray) -> list[int]:
    on = np.nan_to_num(brake, nan=0.0) >= BRAKE_ON
    return [i for i in range(on.size) if on[i] and (i == 0 or not on[i - 1])]


def zone_metrics(grid: np.ndarray, lap: dict[str, np.ndarray], zone: Any) -> dict[str, Any]:
    """One lap's behaviour in one (reference) braking zone. Distances in m, times in s, speeds in km/h."""
    out: dict[str, Any] = {"onset_m": None, "braking_distance_m": None, "braking_duration_s": None}
    near = [i for i in brake_onsets(lap["brake"]) if abs(grid[i] - zone.start_m) <= ONSET_SEARCH_M]
    if near:
        onset = min(near, key=lambda i: abs(grid[i] - zone.start_m))
        released = np.nonzero(np.nan_to_num(lap["brake"][onset:], nan=0.0) < BRAKE_ON)[0]
        release = onset + int(released[0]) if released.size else grid.size - 1
        out.update(onset_m=float(grid[onset]), braking_distance_m=float(grid[release] - grid[onset]),
                   braking_duration_s=round(float(lap["t"][release] - lap["t"][onset]), 3))

    window = np.nonzero((grid >= zone.start_m) & (grid <= zone.min_m + MIN_SPEED_SEARCH_M))[0]
    speeds = lap["speed"][window]
    if window.size and not np.all(np.isnan(speeds)):
        low = int(window[np.nanargmin(speeds)])
        out.update(min_speed_kmh=round(float(lap["speed"][low]), 1), min_speed_m=float(grid[low]))
        full = np.nonzero(np.nan_to_num(lap["throttle"][low:], nan=0.0) >= FULL_THROTTLE)[0]
        out["throttle_pickup_m"] = float(grid[low + int(full[0])] - grid[low]) if full.size else None
        gears = lap["gear"][window]
        out["min_gear"] = int(np.nanmin(gears)) if not np.all(np.isnan(gears)) else None
    else:
        out.update(min_speed_kmh=None, min_speed_m=None, throttle_pickup_m=None, min_gear=None)

    inside = (grid >= zone.start_m) & (grid <= zone.min_m)
    zone_speeds = lap["speed"][inside]
    out["avg_speed_kmh"] = round(float(np.nanmean(zone_speeds)), 1) if inside.any() else None
    out["max_speed_kmh"] = round(float(np.nanmax(zone_speeds)), 1) if inside.any() else None
    return out
