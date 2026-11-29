"""Distance alignment: where on the lap time is gained or lost (spec §9.4).

- Distance in a lap: integrate speed over time (trapezoid, km/h -> m/s), then scale so the lap's total
  equals the reference lap's (the faster lap in the comparison). No GPS: distance is approximate.
- Both laps are resampled onto a common 10 m grid: linear interpolation for time, speed, throttle and
  RPM; the previous sample (a step) for brake and gear.
- Delta(d) = t_A(d) - t_B(d); positive means A is behind at that point. Its final value is the lap-time gap.
- Braking zones come from the reference lap: a zone starts where the brake goes on and ends at the speed
  minimum; zones closer than 100 m are merged. At ~3.7 Hz one sample spans 20-25 m at 300 km/h, so
  braking-point differences under about 25 m are not meaningful; results carry resolution_m.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any

import numpy as np

GRID_STEP_M = 10.0
MERGE_GAP_M = 100.0
RISE_KMH = 20.0  # leaving a corner: speed back this far above its minimum with the brake off
BRAKE_ON = 50.0


@dataclass
class LapTrace:
    t: np.ndarray  # seconds from the lap start, with boundary points at 0 and lap_time
    speed: np.ndarray  # km/h; NaN = missing
    throttle: np.ndarray
    brake: np.ndarray
    gear: np.ndarray
    rpm: np.ndarray
    lap_time: float
    sample_interval: float  # median seconds between samples


@dataclass(frozen=True)
class Zone:
    number: int
    label: str
    start_m: float
    min_m: float
    min_speed: float


@dataclass
class AlignedPair:
    grid: np.ndarray
    length: float
    a: dict[str, np.ndarray]
    b: dict[str, np.ndarray]
    delta: np.ndarray  # t_a - t_b on the grid
    reference: str  # "a" or "b": the faster lap, whose distance and zones are used
    resolution_m: float


def _value(sample: dict[str, Any], field: str) -> float:
    """Missing and placeholder readings (verification notes §3.3) become NaN."""
    v = sample.get(field)
    if v is None:
        return np.nan
    if field == "brake" and v not in (0, 100):
        return np.nan
    if field == "throttle" and not 0 <= v <= 100:
        return np.nan
    if field == "n_gear" and not 0 <= v <= 8:
        return np.nan
    return float(v)


def build_trace(samples: list[dict[str, Any]], lap_start: datetime, lap_time: float) -> LapTrace:
    rows = sorted((((s["date"] - lap_start).total_seconds(), s) for s in samples), key=lambda r: r[0])
    rows = [(t, s) for t, s in rows if 0 <= t < lap_time]
    if not rows:
        raise ValueError("no telemetry in this lap")
    times = [t for t, _ in rows]
    columns = {f: [_value(s, f) for _, s in rows] for f in ("speed", "throttle", "brake", "n_gear", "rpm")}
    t = np.array([0.0] + times + [lap_time])
    pad = {f: np.array([v[0]] + v + [v[-1]]) for f, v in columns.items()}
    interval = float(np.median(np.diff(times))) if len(times) > 1 else 0.27
    return LapTrace(t, pad["speed"], pad["throttle"], pad["brake"], pad["n_gear"], pad["rpm"], lap_time, interval)


def _fill(x: np.ndarray, values: np.ndarray) -> np.ndarray:
    ok = ~np.isnan(values)
    if not ok.any():
        return np.zeros_like(values)
    return np.interp(x, x[ok], values[ok])


def cumulative_distance(trace: LapTrace) -> np.ndarray:
    v = _fill(trace.t, trace.speed) / 3.6
    return np.concatenate([[0.0], np.cumsum((v[1:] + v[:-1]) / 2 * np.diff(trace.t))])


def _interp_valid(grid: np.ndarray, d: np.ndarray, values: np.ndarray) -> np.ndarray:
    ok = ~np.isnan(values)
    if not ok.any():
        return np.full(grid.shape, np.nan)
    return np.interp(grid, d[ok], values[ok])


def _step(grid: np.ndarray, d: np.ndarray, values: np.ndarray) -> np.ndarray:
    filled = values.copy()
    for i in range(1, filled.size):  # carry the previous valid reading over missing ones
        if np.isnan(filled[i]):
            filled[i] = filled[i - 1]
    idx = np.clip(np.searchsorted(d, grid, side="right") - 1, 0, d.size - 1)
    return filled[idx]


def _on_grid(trace: LapTrace, d: np.ndarray, grid: np.ndarray) -> dict[str, np.ndarray]:
    return {"t": np.interp(grid, d, trace.t), "speed": _interp_valid(grid, d, trace.speed),
            "throttle": _interp_valid(grid, d, trace.throttle), "rpm": _interp_valid(grid, d, trace.rpm),
            "brake": _step(grid, d, trace.brake), "gear": _step(grid, d, trace.gear)}


def align(a: LapTrace, b: LapTrace, step: float = GRID_STEP_M) -> AlignedPair:
    reference = "a" if a.lap_time <= b.lap_time else "b"
    da, db = cumulative_distance(a), cumulative_distance(b)
    length = float((da if reference == "a" else db)[-1])
    da, db = da * (length / da[-1]), db * (length / db[-1])
    grid = np.arange(0.0, length, step)
    if grid[-1] < length:
        grid = np.append(grid, length)
    pa, pb = _on_grid(a, da, grid), _on_grid(b, db, grid)
    ref = a if reference == "a" else b
    resolution = float(np.nanmax(ref.speed)) / 3.6 * ref.sample_interval
    return AlignedPair(grid, length, pa, pb, pa["t"] - pb["t"], reference, round(resolution, 1))


def braking_zones(grid: np.ndarray, speed: np.ndarray, brake: np.ndarray, merge_gap: float = MERGE_GAP_M,
                  rise: float = RISE_KMH) -> list[Zone]:
    on = np.nan_to_num(brake, nan=0.0) >= BRAKE_ON
    onsets = [i for i in range(on.size) if on[i] and (i == 0 or not on[i - 1])]
    raw: list[list[float]] = []
    for k, i in enumerate(onsets):
        stop = onsets[k + 1] if k + 1 < len(onsets) else grid.size
        lowest, low_i = speed[i], i
        for j in range(i + 1, stop):
            s = speed[j]
            if np.isnan(s):
                continue
            if np.isnan(lowest) or s < lowest:
                lowest, low_i = s, j
            elif s > lowest + rise and not on[j]:
                break
        raw.append([float(grid[i]), float(grid[low_i]), float(lowest)])
    merged: list[list[float]] = []
    for start, low_m, low_v in raw:
        if merged and start - merged[-1][1] < merge_gap:
            if low_v < merged[-1][2]:
                merged[-1][1], merged[-1][2] = low_m, low_v
        else:
            merged.append([start, low_m, low_v])
    return [Zone(n + 1, f"Zone {n + 1}", s, m, round(v, 1)) for n, (s, m, v) in enumerate(merged)]


def segments(zones: list[Any], length: float) -> list[dict[str, Any]]:
    """Braking zones and the straights between them, in lap order."""
    if not zones:
        return [{"kind": "lap", "label": "Whole lap", "start_m": 0.0, "end_m": length}]
    parts = [{"kind": "straight", "label": f"Start to {zones[0].label}", "start_m": 0.0, "end_m": zones[0].start_m}]
    for zone, following in zip(zones, list(zones[1:]) + [None]):
        parts.append({"kind": "zone", "label": zone.label, "start_m": zone.start_m, "end_m": zone.min_m})
        end, to = (following.start_m, following.label) if following else (length, "finish")
        parts.append({"kind": "straight", "label": f"{zone.label} to {to}", "start_m": zone.min_m, "end_m": end})
    return parts


def segment_deltas(grid: np.ndarray, delta: np.ndarray, parts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Time lost by A in each segment = delta at its end minus delta at its start (positive: A lost time)."""
    return [{**p, "time_delta_s": float(np.interp(p["end_m"], grid, delta) - np.interp(p["start_m"], grid, delta))}
            for p in parts]
