"""Response models for the analytics endpoints (spec §12). Units: s, m, km/h, %, rpm."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel

from app.schemas.api import Lap


class ClassifiedLap(Lap):
    clean: bool
    reasons: list[str]  # lap_1, pit_out_lap, in_lap, race_period:SC|VSC|RED, no_lap_time, telemetry_incomplete
    flags: list[str]  # slower_than_107pct
    valid_samples: int | None
    max_gap_s: float | None


class Conditions(BaseModel):
    compound: str | None
    tyre_age_laps: int | None
    track_temperature_c: float | None


class ZoneMetrics(BaseModel):
    onset_m: float | None
    braking_distance_m: float | None
    braking_duration_s: float | None
    min_speed_kmh: float | None
    min_speed_m: float | None
    throttle_pickup_m: float | None
    min_gear: int | None
    avg_speed_kmh: float | None
    max_speed_kmh: float | None


class LapZone(ZoneMetrics):
    number: int
    label: str  # "Turn N" where verified circuit data matches, otherwise "Zone N"
    start_m: float
    min_m: float


class Consistency(BaseModel):
    laps: int
    std_s: float | None
    mad_s: float | None


class StintSummary(BaseModel):
    stint_number: int | None
    compound: str | None
    clean_laps: list[int]
    consistency: Consistency
    degradation_s_per_lap: float | None
    note: str


class LapDetail(BaseModel):
    driver_number: int
    acronym: str | None
    lap_number: int
    lap_duration: float | None
    sectors: list[float | None]
    speed_traps: dict[str, int | None]
    clean: bool | None
    reasons: list[str]
    flags: list[str]
    conditions: Conditions


class LapTrace(BaseModel):
    distance_m: list[float | None]
    speed: list[float | None]
    throttle: list[float | None]
    brake: list[float | None]
    gear: list[float | None]


class LapAnalysis(BaseModel):
    lap: LapDetail
    zones: list[LapZone]
    full_throttle_share: float | None
    braking_events: int
    max_speed_kmh: float | None
    max_rpm: float | None
    gear_usage: dict[str, float]
    rpm_by_gear: dict[str, float]
    stint: StintSummary | None
    trace: LapTrace
    resolution_m: float
    limitations: list[str]


class ComparedLap(BaseModel):
    driver_number: int
    acronym: str | None
    lap_number: int
    lap_duration: float | None
    clean: bool | None
    reasons: list[str]
    conditions: Conditions


class ComparedLaps(BaseModel):
    a: ComparedLap
    b: ComparedLap
    selection: str
    reference: str


class Segment(BaseModel):
    kind: str
    label: str
    start_m: float
    end_m: float
    time_delta_s: float  # positive: driver A lost time in this segment


class ZoneDeltas(BaseModel):
    onset_m: float | None  # positive: A brakes later
    braking_duration_s: float | None
    min_speed_kmh: float | None
    throttle_pickup_m: float | None


class ComparedZone(BaseModel):
    number: int
    label: str
    start_m: float
    min_m: float
    a: ZoneMetrics
    b: ZoneMetrics
    deltas: ZoneDeltas


class ComparisonTrace(BaseModel):
    distance_m: list[float | None]
    delta_s: list[float | None]
    speed_a: list[float | None]
    speed_b: list[float | None]
    throttle_a: list[float | None]
    throttle_b: list[float | None]
    brake_a: list[float | None]
    brake_b: list[float | None]


class Comparison(BaseModel):
    laps: ComparedLaps
    lap_delta_s: float | None
    sector_deltas_s: list[float | None]
    speed_trap_deltas_kmh: dict[str, float | None]
    segments: list[Segment]
    biggest_losses: list[Segment]
    biggest_gains: list[Segment]
    zones: list[ComparedZone]
    full_throttle_share: dict[str, float | None]
    trace: ComparisonTrace
    resolution_m: float
    limitations: list[str]


class DriverPace(BaseModel):
    driver_number: int
    laps_before: list[int]
    laps_after: list[int]
    median_before_s: float | None
    median_after_s: float | None
    change_s: float | None


class PitActivity(BaseModel):
    driver_number: int
    lap_number: int | None
    date: datetime
    lane_duration: float | None
    is_stop: bool | None  # False/None: a pit-lane pass or not yet determined


class RaceEvent(BaseModel):
    period_type: str
    start: datetime
    end: datetime | None
    start_lap: int | None
    end_lap: int | None
    drivers: list[DriverPace]
    pit_stops: list[PitActivity]
    note: str


class RaceEvents(BaseModel):
    session_key: int
    events: list[RaceEvent]
