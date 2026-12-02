"""Response models for the read endpoints (spec §12)."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class SessionSummary(BaseModel):
    session_key: int
    session_name: str | None
    session_type: str | None
    year: int | None
    location: str | None
    country_name: str | None
    circuit_short_name: str | None
    date_start: datetime | None
    date_end: datetime | None


class SessionList(BaseModel):
    items: list[SessionSummary]
    total: int
    limit: int
    offset: int


class PeriodSpan(BaseModel):
    period_type: str  # SC, VSC or RED
    start_lap: int | None
    end_lap: int | None


class SessionDetail(SessionSummary):
    laps: int | None
    drivers: int
    race_periods: int  # rows stored by the analytics run
    periods: list[PeriodSpan]  # derived from race control on every read
    telemetry_samples: int
    telemetry_from: datetime | None
    telemetry_to: datetime | None


class Driver(BaseModel):
    driver_number: int
    name_acronym: str | None
    full_name: str | None
    broadcast_name: str | None
    team_name: str | None
    team_colour: str | None
    headshot_url: str | None


class SessionResult(BaseModel):
    """One row of the official classification (OpenF1 session_result)."""
    position: int | None
    driver_number: int
    acronym: str | None
    full_name: str | None
    team_name: str | None
    team_colour: str | None
    laps: int | None
    points: float | None
    duration_s: float | None
    gap_to_leader_s: float | None
    gap_to_leader: str | None
    status: str  # Finished, DNF, DNS or DSQ


class RaceControlNote(BaseModel):
    date: datetime
    lap: int | None
    category: str | None
    flag: str | None
    message: str


class TrackStatus(BaseModel):
    status: Literal["GREEN", "SC", "VSC", "RED", "CHEQUERED"]
    message: RaceControlNote | None  # the latest race-control message, blue flags skipped


class WeatherNow(BaseModel):
    date: datetime
    air_temperature_c: float | None
    track_temperature_c: float | None
    humidity_pct: float | None
    rainfall: bool | None
    wind_speed_ms: float | None
    wind_direction_deg: int | None


class OrderEntry(BaseModel):
    position: int
    driver_number: int
    acronym: str | None
    team_name: str | None
    team_colour: str | None
    laps_completed: int
    behind_leader_s: float | None
    laps_behind: int | None
    behind_car_ahead_s: float | None
    compound: str | None
    tyre_age_laps: int | None
    stops: int
    retired: bool


class ProgressPoint(BaseModel):
    lap: int
    position: int
    behind_leader_s: float | None
    laps_behind: int | None


class StintBar(BaseModel):
    compound: str | None
    lap_start: int
    lap_end: int | None
    tyre_age_at_start: int | None  # laps the set had already done when fitted; 0 = new


class ProgressDriver(BaseModel):
    driver_number: int
    acronym: str | None
    team_name: str | None
    team_colour: str | None
    final_position: int | None  # official; null without a result or for unclassified cars
    status: str | None  # Finished, DNF, DNS or DSQ; null without a result
    last_lap: int
    points: list[ProgressPoint]
    stints: list[StintBar]


class RaceProgress(BaseModel):
    """Every car's lap-by-lap position, gap and tyre stints (feeds the Fan Overview charts)."""
    session_key: int
    total_laps: int
    drivers: list[ProgressDriver]
    provenance: dict[str, str]


class SectorDriver(BaseModel):
    driver_number: int
    acronym: str | None
    team_colour: str | None
    laps_used: int
    best: list[float | None]  # sectors 1-3, seconds
    median: list[float | None]
    top_speed_kmh: int | None


class SectorBest(BaseModel):
    sector: int
    time_s: float
    driver_number: int
    acronym: str | None


class Sectors(BaseModel):
    """Field-best sectors and each driver's best and median (feeds the Fan Overview heat map)."""
    session_key: int
    field_best: list[SectorBest]
    drivers: list[SectorDriver]
    provenance: dict[str, str]


class StintPace(BaseModel):
    stint_number: int | None
    compound: str | None
    lap_start: int | None
    lap_end: int | None
    clean_laps: int
    median_clean_s: float | None
    degradation_s_per_lap: float | None  # Theil-Sen over the stint's clean laps; None under 3 laps


class PaceRow(BaseModel):
    driver_number: int
    acronym: str | None
    team_colour: str | None
    laps: int  # laps with a classification
    clean_laps: int
    excluded_laps: int
    excluded: dict[str, int]  # reason (as in ClassifiedLap.reasons) -> laps; a lap counts once per reason
    best_clean_s: float | None
    best_clean_lap: int | None
    median_clean_s: float | None
    std_s: float | None
    mad_s: float | None
    rank: int | None  # by median clean lap among drivers with >= 3 clean laps; 1 = quickest
    behind_best_median_s: float | None
    stints: list[StintPace]


class Pace(BaseModel):
    """Race pace per driver from clean laps (feeds the Pace card on the Race Analysis page)."""
    session_key: int
    total_laps: int
    clean_laps: int
    ranked: int
    drivers: list[PaceRow]
    provenance: dict[str, str]


class StoryMoment(BaseModel):
    lap: int
    kind: Literal["start", "safety_car", "vsc", "red_flag", "retirement", "penalty", "fastest_lap", "finish"]
    title: str
    detail: str
    drivers: list[int]
    provenance: Literal["official", "derived"]


class RaceStory(BaseModel):
    """The race's moments in lap order (feeds the Fan Overview story timeline)."""
    session_key: int
    moments: list[StoryMoment]


class Evidence(BaseModel):
    kind: Literal["result", "lap", "driver", "anomaly"]
    lap: int | None
    drivers: list[int]
    anomaly_id: str | None


class Takeaway(BaseModel):
    id: str
    text: str
    evidence: Evidence
    provenance: Literal["official", "derived"]


class Takeaways(BaseModel):
    """Deterministic sentences about the race, each with a link to its evidence."""
    session_key: int
    persona: Literal["fan", "engineer"]
    items: list[Takeaway]


class FastestLap(BaseModel):
    driver_number: int
    acronym: str | None
    lap: int
    time_s: float


class RaceState(BaseModel):
    """The race at a moment (spec §12): a lap, or a replay-clock time resolved to the leader's lap."""
    session_key: int
    lap: int
    total_laps: int
    moment: datetime | None
    race_time_s: float | None
    track_status: TrackStatus
    weather: WeatherNow | None
    order: list[OrderEntry]
    fastest_lap: FastestLap | None
    provenance: dict[str, str]


class Lap(BaseModel):
    driver_number: int
    lap_number: int
    date_start: datetime | None
    lap_duration: float | None
    duration_sector_1: float | None
    duration_sector_2: float | None
    duration_sector_3: float | None
    i1_speed: int | None
    i2_speed: int | None
    st_speed: int | None
    is_pit_out_lap: bool | None


class TelemetryPoint(BaseModel):
    date: datetime
    speed: int | None
    rpm: int | None
    throttle: int | None
    brake: int | None
    n_gear: int | None
    drs: int | None


class Telemetry(BaseModel):
    session_key: int
    driver_number: int
    lap_number: int | None
    start: datetime
    end: datetime
    total_points: int
    downsampled: bool
    placeholder_samples: int
    points: list[TelemetryPoint]


class WorkerHealth(BaseModel):
    alive: bool
    age_s: float | None


class ProducerState(WorkerHealth):
    state: str | None
    active_replay_id: uuid.UUID | None


class ConsumerState(WorkerHealth):
    broker_connected: bool | None
    processed_total: int | None
    failed_total: int | None
    lag: dict[str, int]


class RunState(BaseModel):
    replay_id: uuid.UUID
    session_key: int
    status: str
    mode: str
    requested_speed: float | None
    effective_speed: float | None
    drivers: list[int] | None
    range_start: datetime | None
    range_end: datetime | None
    events_published: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


class CheckpointState(BaseModel):
    phase: str
    window_end: datetime | None
    windows_completed: int
    events_published: int


class ProgressTotals(BaseModel):
    processed: int
    inserted: int
    duplicates: int
    placeholders: int


class ReplayStatus(BaseModel):
    producer: ProducerState
    consumer: ConsumerState
    run: RunState | None
    checkpoint: CheckpointState | None
    progress: ProgressTotals | None
    replay_clock: datetime | None
