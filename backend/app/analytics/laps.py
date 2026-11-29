"""Lap segmentation, telemetry completeness and the clean-lap filter (spec §9.1, §9.3)."""

from __future__ import annotations

import statistics
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from app.analytics.race_periods import RacePeriod

# Telemetry-complete thresholds, from the Phase 0 sampling measurements (verification notes §4).
MIN_SAMPLES_PER_SECOND = 3.3
MAX_GAP_SECONDS = 2.5
SLOW_LAP_FACTOR = 1.07


@dataclass(frozen=True)
class LapRow:
    driver_number: int
    lap_number: int
    date_start: datetime | None
    lap_duration: float | None
    is_pit_out_lap: bool | None


@dataclass(frozen=True)
class Completeness:
    valid_samples: int
    rate: float  # valid samples per second
    max_gap: float  # seconds, including from the lap start and to the lap end
    complete: bool


@dataclass(frozen=True)
class LapClass:
    driver_number: int
    lap_number: int
    lap_duration: float | None
    clean: bool
    reasons: list[str] = field(default_factory=list)
    flags: list[str] = field(default_factory=list)
    completeness: Completeness | None = None


def lap_windows(laps: list[LapRow]) -> dict[tuple[int, int], tuple[datetime, datetime]]:
    """[date_start(N), date_start(N+1)); the final lap ends at date_start + lap_duration."""
    by_driver: dict[int, list[LapRow]] = {}
    for lap in laps:
        by_driver.setdefault(lap.driver_number, []).append(lap)
    windows = {}
    for driver, rows in by_driver.items():
        rows.sort(key=lambda r: r.lap_number)
        for lap, following in zip(rows, rows[1:] + [None]):
            if lap.date_start is None:
                continue
            if following is not None and following.date_start is not None and following.lap_number == lap.lap_number + 1:
                windows[(driver, lap.lap_number)] = (lap.date_start, following.date_start)
            elif lap.lap_duration is not None:
                windows[(driver, lap.lap_number)] = (lap.date_start, lap.date_start + timedelta(seconds=lap.lap_duration))
    return windows


def completeness(valid_samples: int, first: datetime | None, last: datetime | None, max_inner_gap: float | None,
                 start: datetime, end: datetime) -> Completeness:
    """Placeholder samples are already excluded from the counts (spec §5)."""
    span = (end - start).total_seconds()
    if not valid_samples or first is None or last is None:
        return Completeness(0, 0.0, round(span, 3), False)
    gaps = [(first - start).total_seconds(), (end - last).total_seconds(), max_inner_gap or 0.0]
    rate = round(valid_samples / span, 3)
    max_gap = round(max(gaps), 3)
    return Completeness(valid_samples, rate, max_gap, rate >= MIN_SAMPLES_PER_SECOND and max_gap <= MAX_GAP_SECONDS)


def _overlaps(start: datetime, end: datetime, period: RacePeriod) -> bool:
    return start < (period.end or datetime.max.replace(tzinfo=start.tzinfo)) and period.start < end


def classify_laps(laps: list[LapRow], pit_in_laps: set[tuple[int, int]], periods: list[RacePeriod],
                  complete: dict[tuple[int, int], Completeness]) -> list[LapClass]:
    """Every lap with its exclusion reasons; clean laps slower than 107 % of the driver's clean median are flagged."""
    windows = lap_windows(laps)
    classes = []
    for lap in sorted(laps, key=lambda r: (r.driver_number, r.lap_number)):
        key = (lap.driver_number, lap.lap_number)
        reasons = []
        if lap.lap_number == 1:
            reasons.append("lap_1")
        if lap.is_pit_out_lap:
            reasons.append("pit_out_lap")
        if key in pit_in_laps:
            reasons.append("in_lap")
        window = windows.get(key)
        if window:
            for kind in dict.fromkeys(p.period_type for p in periods if _overlaps(*window, p)):
                reasons.append(f"race_period:{kind}")
        if lap.lap_duration is None:
            reasons.append("no_lap_time")
        check = complete.get(key)
        if not reasons and (check is None or not check.complete):
            reasons.append("telemetry_incomplete")
        classes.append(LapClass(lap.driver_number, lap.lap_number, lap.lap_duration, not reasons, reasons, [], check))

    medians = {}
    for driver in {c.driver_number for c in classes}:
        times = [c.lap_duration for c in classes if c.driver_number == driver and c.clean]
        if times:
            medians[driver] = statistics.median(times)
    for c in classes:
        if c.clean and c.lap_duration > SLOW_LAP_FACTOR * medians[c.driver_number]:
            c.flags.append("slower_than_107pct")
    return classes
