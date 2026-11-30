"""Anomaly detection methods (spec §10). Each compares a driver's lap with that driver's own clean laps.

Robust z = 0.6745 x (x - median) / MAD (Iglewicz-Hoaglin). When the MAD is 0 (most laps identical), the
mean absolute deviation is used instead (scale = 1.253314 x mean |x - median|); when that is 0 too, no lap
differs and nothing is flagged. Results are "unusual telemetry patterns", never faults or failures.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

import numpy as np

METHOD_VERSION = "1.0"
Z_LIMIT = 3.5
RPM_Z_LIMIT = 5.0
MIN_RUN_M = 100.0
RPM_MIN_SAMPLES = 3
MIN_BASELINE_LAPS = 5
SPEED_MAD_FLOOR_KMH = 1.0  # speeds are whole km/h: never treat a profile as tighter than 1 km/h
FULL_THROTTLE = 99.0
BRAKE_ON = 50.0
HARD_DECEL_KMH_S = 60.0  # off the brake, 0.08 % of samples slowed this fast; on it, a third (verification notes §3)
COUNT_SCALE_FLOOR = 1.0  # one event is the resolution of a count
LIFT_BELOW = 80.0
ZONE_MARGIN_M = 50.0

# Stored with every anomaly: how it was found, and the rule that flagged it.
METHODS = {
    "lap_time_outlier": ("Robust z (median/MAD) of the lap time against the driver's clean laps", "|z| > 3.5"),
    "speed_deficit": ("Robust z of speed against the driver's median distance-aligned speed profile over clean laps",
                      "z > 3.5 for at least 100 m"),
    "braking_onset_shift": ("Robust z of the brake onset against the driver's median onset for the zone",
                            "|z| > 3.5 and shift > resolution_m"),
    "rpm_per_gear": ("Robust z of RPM against the driver's RPM distribution in that gear",
                     "|z| > 5 for at least 3 samples"),
    "throttle_irregularity": ("Robust z of the lift-and-reapply count per lap (outside braking zones) against the "
                              "driver's clean laps", "z > 3.5"),
}
ANOMALY_TYPES = tuple(METHODS)


@dataclass
class Finding:
    anomaly_type: str
    driver_number: int
    lap_number: int
    observed: float
    baseline: float
    robust_z: float
    start_m: float | None = None
    end_m: float | None = None
    start_s: float | None = None  # seconds into the lap
    end_s: float | None = None
    detail: dict[str, Any] = field(default_factory=dict)

    @property
    def severity(self) -> str:
        return severity(self.robust_z)


def robust_scale(values: np.ndarray) -> tuple[float, float | None]:
    """(median, scale) with z = (x - median) / scale; scale is None when every value is the same."""
    values = values[~np.isnan(values)]
    median = float(np.median(values))
    deviations = np.abs(values - median)
    mad = float(np.median(deviations))
    if mad > 0:
        return median, mad / 0.6745
    mean_ad = float(np.mean(deviations))
    return (median, 1.253314 * mean_ad) if mean_ad > 0 else (median, None)


def severity(z: float) -> str:
    """Heuristic bands on |robust z|: 3.5-5 low, 5-8 medium, above 8 high."""
    z = abs(z)
    return "low" if z < 5 else "medium" if z <= 8 else "high"


def lap_time_outliers(laps: list[tuple[int, float]], driver_number: int = 0) -> list[Finding]:
    if len(laps) < MIN_BASELINE_LAPS:
        return []
    median, scale = robust_scale(np.array([t for _, t in laps], dtype=float))
    if scale is None:
        return []
    return [Finding("lap_time_outlier", driver_number, n, t, median, (t - median) / scale)
            for n, t in laps if abs((t - median) / scale) > Z_LIMIT]


def speed_deficits(grid: np.ndarray, profiles: dict[int, np.ndarray], driver_number: int = 0) -> list[Finding]:
    """Stretches of at least 100 m where a lap ran slower than the driver's median profile by robust z > 3.5."""
    if len(profiles) < MIN_BASELINE_LAPS:
        return []
    laps = sorted(profiles)
    stack = np.vstack([profiles[n] for n in laps])
    median = np.nanmedian(stack, axis=0)
    scale = np.maximum(np.nanmedian(np.abs(stack - median), axis=0), SPEED_MAD_FLOOR_KMH) / 0.6745
    step = float(grid[1] - grid[0]) if grid.size > 1 else 10.0
    findings = []
    for n, speed in zip(laps, stack):
        z = np.nan_to_num((median - speed) / scale, nan=0.0)
        slow = np.append(z > Z_LIMIT, False)
        i = 0
        while i < grid.size:
            if not slow[i]:
                i += 1
                continue
            j = i
            while slow[j + 1]:
                j += 1
            length = min(float(grid[j]) + step, float(grid[-1])) - float(grid[i])  # each point stands for one step
            if length >= MIN_RUN_M:
                part = slice(i, j + 1)
                deficit = median[part] - speed[part]
                findings.append(Finding(
                    "speed_deficit", driver_number, n, round(float(np.nanmean(speed[part])), 1),
                    round(float(np.nanmean(median[part])), 1), float(np.max(z[part])),
                    start_m=float(grid[i]), end_m=float(grid[j]),
                    detail={"avg_deficit_kmh": round(float(np.nanmean(deficit)), 1),
                            "max_deficit_kmh": round(float(np.nanmax(deficit)), 1), "length_m": round(length, 1)}))
            i = j + 1
    return findings


def braking_onset_shifts(onsets: dict[str, dict[int, float]], resolution_m: float,
                         driver_number: int = 0) -> list[Finding]:
    """Per braking zone: onsets far from the driver's median (robust z > 3.5) and further away than the resolution."""
    findings = []
    for zone, by_lap in onsets.items():
        values = {n: v for n, v in by_lap.items() if v is not None}
        if len(values) < MIN_BASELINE_LAPS:
            continue
        median, scale = robust_scale(np.array(list(values.values()), dtype=float))
        if scale is None:
            continue
        for n, onset in values.items():
            z = (onset - median) / scale
            shift = onset - median
            if abs(z) > Z_LIMIT and abs(shift) > resolution_m:
                findings.append(Finding("braking_onset_shift", driver_number, n, onset, median, z,
                                        start_m=min(onset, median), end_m=max(onset, median),
                                        detail={"zone": zone, "shift_m": round(abs(shift), 1),
                                                "direction": "earlier" if shift < 0 else "later"}))
    return findings


def braking_samples(t: np.ndarray, speed: np.ndarray, brake: np.ndarray) -> np.ndarray:
    """True where the brake is on, or the car slowed faster than 60 km/h per second since the previous sample:
    the brake reading sometimes stays 0 through a real stop (HAM lap 4, about 3 g with brake 0)."""
    on = np.nan_to_num(brake, nan=0.0) >= BRAKE_ON
    with np.errstate(divide="ignore", invalid="ignore"):
        rate = np.diff(speed) / np.diff(t)
    hard = np.concatenate([[False], np.nan_to_num(rate, nan=0.0, posinf=0.0, neginf=0.0) < -HARD_DECEL_KMH_S])
    return on | hard


def rpm_per_gear(laps: dict[int, tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]],
                 driver_number: int = 0) -> list[Finding]:
    """Runs of 3+ samples whose RPM is far outside the driver's usual RPM in that gear (robust z > 5).

    `laps` maps lap number -> (seconds into the lap, gear, rpm, braking) per sample, with placeholders already
    NaN and `braking` from braking_samples(). Braking samples are left out of both the baseline and the
    search: OpenF1's gear reading lags the downshifts (it can read 8 for ~2 s of braking while RPM follows
    the lower gears; verification notes §3), so RPM against that gear means nothing there.
    """
    if len(laps) < MIN_BASELINE_LAPS:
        return []
    off_brake = {n: ~np.asarray(b, dtype=bool) for n, (_, _, _, b) in laps.items()}
    gears = np.concatenate([np.where(off_brake[n], g, np.nan) for n, (_, g, _, _) in laps.items()])
    rpms = np.concatenate([r for _, _, r, _ in laps.values()])
    usual = {}
    for gear in np.unique(gears[~np.isnan(gears)]):
        if gear < 1:
            continue
        in_gear = rpms[(gears == gear) & ~np.isnan(rpms)]
        if in_gear.size >= 50:
            usual[gear] = robust_scale(in_gear)
    findings = []
    for n, (t, gear, rpm, _) in sorted(laps.items()):
        gear = np.where(off_brake[n], gear, np.nan)  # braking samples are never part of a run
        z = np.zeros(t.size)
        for g, (median, scale) in usual.items():
            if scale is not None:
                mask = (gear == g) & ~np.isnan(rpm)
                z[mask] = (rpm[mask] - median) / scale
        i = 0
        while i < t.size:
            if abs(z[i]) <= RPM_Z_LIMIT:
                i += 1
                continue
            j = i
            while j + 1 < t.size and abs(z[j + 1]) > RPM_Z_LIMIT and gear[j + 1] == gear[i] and np.sign(z[j + 1]) == np.sign(z[i]):
                j += 1
            if j - i + 1 >= RPM_MIN_SAMPLES:
                peak = i + int(np.argmax(np.abs(z[i:j + 1])))
                findings.append(Finding("rpm_per_gear", driver_number, n, float(rpm[peak]), usual[gear[i]][0],
                                        float(z[peak]), start_s=float(t[i]), end_s=float(t[j]),
                                        detail={"gear": int(gear[i]), "samples": j - i + 1}))
            i = j + 1
    return findings


def lift_events(grid: np.ndarray, throttle: np.ndarray, brake: np.ndarray, zones: list[Any]) -> int:
    """Lift-and-reapply events: full throttle, a lift below 80 %, back to full, with no braking in between,
    and the lift's lowest point outside every braking zone (with a 50 m margin)."""
    def in_zone(d: float) -> bool:
        return any(z.start_m - ZONE_MARGIN_M <= d <= z.min_m + ZONE_MARGIN_M for z in zones)

    count, armed, lifting, braked, low = 0, False, False, False, 0
    for i, value in enumerate(throttle):
        if np.isnan(value):
            continue
        braking = not np.isnan(brake[i]) and brake[i] >= BRAKE_ON
        if not lifting:
            if value >= FULL_THROTTLE:
                armed = True
            elif value < LIFT_BELOW and armed:
                lifting, braked, low = True, braking, i
        else:
            braked = braked or braking
            if value < throttle[low]:
                low = i
            if value >= FULL_THROTTLE:
                if not braked and not in_zone(float(grid[low])):
                    count += 1
                lifting = False
    return count


def throttle_irregularity(counts: dict[int, int], driver_number: int = 0) -> list[Finding]:
    """Laps with many more lift-and-reapply events than the driver's usual (robust z > 3.5). The scale is
    floored at one event, so z never exceeds the number of extra events: when a driver usually never lifts,
    one lift (z would be 33 from the MAD-0 fallback) is not "irregular"; four more than usual are."""
    if len(counts) < MIN_BASELINE_LAPS:
        return []
    median, scale = robust_scale(np.array(list(counts.values()), dtype=float))
    if scale is None:
        return []
    scale = max(scale, COUNT_SCALE_FLOOR)
    return [Finding("throttle_irregularity", driver_number, n, float(c), median, (c - median) / scale,
                    detail={"events": c}) for n, c in sorted(counts.items()) if (c - median) / scale > Z_LIMIT]


def explain(f: Finding, acronym: str, situation: list[str] | tuple[str, ...] = ()) -> str:
    """Template explanation from the numbers (no LLM), always "unusual", never "fault". `situation` names what
    was special about the lap (a restart, the final lap), so the reader sees the likely reason too."""
    text = _describe(f, acronym)
    return text + (f" It was {' and '.join(situation)}." if situation else "")


def _describe(f: Finding, acronym: str) -> str:
    z = f"robust z {f.robust_z:+.1f}"
    if f.anomaly_type == "lap_time_outlier":
        direction = "slower" if f.observed > f.baseline else "faster"
        return (f"Unusual lap time: {acronym} took {f.observed:.3f} s on lap {f.lap_number}, "
                f"{abs(f.observed - f.baseline):.3f} s {direction} than their median clean lap ({f.baseline:.3f} s; {z}).")
    if f.anomaly_type == "speed_deficit":
        length = f.detail.get("length_m", (f.end_m or 0) - (f.start_m or 0))
        return (f"Unusual telemetry pattern: on lap {f.lap_number}, {acronym} was slower than their usual speed profile "
                f"for {length:.0f} m (from {f.start_m:,.0f} m to {f.end_m:,.0f} m), by {f.detail['avg_deficit_kmh']:.1f} km/h "
                f"on average (robust z up to {f.robust_z:.1f}).")
    if f.anomaly_type == "braking_onset_shift":
        return (f"Unusual braking point: on lap {f.lap_number}, {acronym} started braking for {f.detail['zone']} "
                f"{f.detail['shift_m']:.0f} m {f.detail['direction']} than usual (at {f.observed:,.0f} m against a median "
                f"of {f.baseline:,.0f} m; {z}).")
    if f.anomaly_type == "rpm_per_gear":
        return (f"Unusual RPM for the gear: on lap {f.lap_number}, {acronym}'s RPM in gear {f.detail['gear']} reached "
                f"{f.observed:,.0f} for {f.detail['samples']} samples, against a usual {f.baseline:,.0f} in that gear ({z}).")
    if f.anomaly_type == "throttle_irregularity":
        return (f"Unusual throttle pattern: on lap {f.lap_number}, {acronym} lifted and re-applied the throttle "
                f"{f.detail['events']} times outside braking zones, against a median of {f.baseline:.0f} per lap ({z}).")
    raise ValueError(f"unknown anomaly type {f.anomaly_type}")
