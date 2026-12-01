"""Kafka event envelope, schema version 1 (spec §6.2), as the consumer validates it.

The producer defines the envelope independently (producer/app/events.py); the shared samples in
contracts/events/ keep the two in step. Payloads are OpenF1 records as received: missing values are
null, and unknown fields are kept (OpenF1 adds fields over time).
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, model_validator


def _iso_with_timezone(value: str) -> str:
    if datetime.fromisoformat(value).tzinfo is None:
        raise ValueError("timestamp must include a timezone")
    return value


Timestamp = Annotated[str, AfterValidator(_iso_with_timezone)]


class Payload(BaseModel):
    model_config = ConfigDict(extra="allow", frozen=True)

    session_key: int
    meeting_key: int | None = None


class CarDataPayload(Payload):
    date: Timestamp
    driver_number: int
    speed: int | None = None
    rpm: int | None = None
    throttle: int | None = None
    brake: int | None = None
    n_gear: int | None = None
    drs: int | None = None


class SessionPayload(Payload):
    session_name: str | None = None
    session_type: str | None = None
    date_start: Timestamp | None = None
    date_end: Timestamp | None = None
    year: int | None = None
    location: str | None = None
    country_name: str | None = None
    circuit_key: int | None = None
    circuit_short_name: str | None = None
    gmt_offset: str | None = None


class DriverPayload(Payload):
    driver_number: int
    name_acronym: str | None = None
    full_name: str | None = None
    broadcast_name: str | None = None
    first_name: str | None = None
    last_name: str | None = None
    team_name: str | None = None
    team_colour: str | None = None
    headshot_url: str | None = None


class LapPayload(Payload):
    driver_number: int
    lap_number: int
    date_start: Timestamp | None = None
    lap_duration: float | None = None
    duration_sector_1: float | None = None
    duration_sector_2: float | None = None
    duration_sector_3: float | None = None
    i1_speed: int | None = None
    i2_speed: int | None = None
    st_speed: int | None = None
    is_pit_out_lap: bool | None = None


class StintPayload(Payload):
    driver_number: int
    stint_number: int
    compound: str | None = None
    lap_start: int | None = None
    lap_end: int | None = None
    tyre_age_at_start: int | None = None


class PitPayload(Payload):
    driver_number: int
    date: Timestamp
    lap_number: int | None = None
    lane_duration: float | None = None
    stop_duration: float | None = None


class RaceControlPayload(Payload):
    date: Timestamp
    message: str
    category: str | None = None
    flag: str | None = None
    scope: str | None = None
    sector: int | None = None
    driver_number: int | None = None
    lap_number: int | None = None


class WeatherPayload(Payload):
    date: Timestamp
    air_temperature: float | None = None
    track_temperature: float | None = None
    humidity: float | None = None
    pressure: float | None = None
    rainfall: int | None = None
    wind_direction: int | None = None
    wind_speed: float | None = None


class SessionResultPayload(Payload):
    """The official classification. Races give numbers; OpenF1 also uses "+1 LAP" and lists (qualifying)."""
    driver_number: int
    position: int | None = None
    number_of_laps: int | None = None
    points: float | None = None
    dnf: bool | None = None
    dns: bool | None = None
    dsq: bool | None = None
    duration: float | str | list[float | None] | None = None
    gap_to_leader: float | str | list[float | str | None] | None = None


EventType = Literal["car_data", "session", "driver", "lap", "stint", "pit", "race_control", "weather",
                    "session_result"]

PAYLOAD_MODELS: dict[str, type[Payload]] = {
    "car_data": CarDataPayload,
    "session": SessionPayload,
    "driver": DriverPayload,
    "lap": LapPayload,
    "stint": StintPayload,
    "pit": PitPayload,
    "race_control": RaceControlPayload,
    "weather": WeatherPayload,
    "session_result": SessionResultPayload,
}

SOURCE_ENDPOINT = {
    "car_data": "car_data", "session": "sessions", "driver": "drivers", "lap": "laps",
    "stint": "stints", "pit": "pit", "race_control": "race_control", "weather": "weather",
    "session_result": "session_result",
}

AnyPayload = (CarDataPayload | SessionPayload | DriverPayload | LapPayload | StintPayload
              | PitPayload | RaceControlPayload | WeatherPayload | SessionResultPayload)


class Event(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    event_id: uuid.UUID
    schema_version: Literal[1]
    event_type: EventType
    session_key: int
    meeting_key: int
    driver_number: int | None
    source_endpoint: str
    source_timestamp: Timestamp | None
    ingested_at: Timestamp
    producer_id: str
    replay_id: uuid.UUID
    payload: AnyPayload

    @model_validator(mode="before")
    @classmethod
    def _parse_payload_for_its_type(cls, data: Any) -> Any:
        if isinstance(data, dict) and isinstance(data.get("payload"), dict):
            model = PAYLOAD_MODELS.get(data.get("event_type"))
            if model is not None:
                data = {**data, "payload": model.model_validate(data["payload"])}
        return data

    @model_validator(mode="after")
    def _envelope_matches_payload(self) -> Event:
        if self.source_endpoint != SOURCE_ENDPOINT[self.event_type]:
            raise ValueError(f"source_endpoint {self.source_endpoint!r} does not match event_type {self.event_type!r}")
        if self.payload.session_key != self.session_key:
            raise ValueError("envelope session_key differs from the payload's")
        if "driver_number" in type(self.payload).model_fields and self.payload.driver_number != self.driver_number:
            raise ValueError("envelope driver_number differs from the payload's")
        return self


def validate_event(data: dict[str, Any]) -> Event:
    """Validate one decoded Kafka message; raises pydantic.ValidationError if it's malformed."""
    return Event.model_validate(data)
