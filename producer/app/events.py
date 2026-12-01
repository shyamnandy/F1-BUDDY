"""Kafka event envelope, schema version 1 (spec §6.2).

The backend defines the same envelope independently (backend/app/schemas/events.py);
the shared samples in contracts/events/ keep the two from drifting apart.
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, field_validator

# Fixed for the life of the project: changing it changes every event_id and breaks deduplication.
EVENT_NAMESPACE = uuid.UUID("ad60cb51-784f-4634-937f-1c9e145caeb3")


class EventType(StrEnum):
    CAR_DATA = "car_data"
    SESSION = "session"
    DRIVER = "driver"
    LAP = "lap"
    STINT = "stint"
    PIT = "pit"
    RACE_CONTROL = "race_control"
    WEATHER = "weather"
    SESSION_RESULT = "session_result"  # the official classification (positions, gaps, retirements, points)


SOURCE_ENDPOINT = {
    EventType.CAR_DATA: "car_data",
    EventType.SESSION: "sessions",
    EventType.DRIVER: "drivers",
    EventType.LAP: "laps",
    EventType.STINT: "stints",
    EventType.PIT: "pit",
    EventType.RACE_CONTROL: "race_control",
    EventType.WEATHER: "weather",
    EventType.SESSION_RESULT: "session_result",
}

# The record's own timestamp field, if it has one.
TIMESTAMP_FIELD = {
    EventType.CAR_DATA: "date",
    EventType.SESSION: "date_start",
    EventType.DRIVER: None,
    EventType.LAP: "date_start",
    EventType.STINT: None,
    EventType.PIT: "date",
    EventType.RACE_CONTROL: "date",
    EventType.WEATHER: "date",
    EventType.SESSION_RESULT: None,
}

# OpenF1 has returned the same race-control message with different characters (an en dash once
# came back as U+FFFD), so race-control IDs hash these fields plus the message reduced to ASCII.
RACE_CONTROL_KEY_FIELDS = ("session_key", "date", "category", "flag", "scope", "sector", "driver_number", "lap_number")


def canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def make_event_id(event_type: str, record: dict[str, Any]) -> uuid.UUID:
    """UUIDv5 of f"{event_type}:{canonical JSON of the raw record}" (race control: of its key fields)."""
    event_type = EventType(event_type)
    basis: dict[str, Any] = record
    if event_type is EventType.RACE_CONTROL:
        basis = {field: record.get(field) for field in RACE_CONTROL_KEY_FIELDS}
        basis["message"] = "".join(ch if ord(ch) < 128 else "?" for ch in (record.get("message") or ""))
    return uuid.uuid5(EVENT_NAMESPACE, f"{event_type.value}:{canonical_json(basis)}")


class Envelope(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    event_id: uuid.UUID
    schema_version: Literal[1] = 1
    event_type: EventType
    session_key: int
    meeting_key: int
    driver_number: int | None
    source_endpoint: str
    source_timestamp: str | None  # kept exactly as OpenF1 sent it (original precision)
    ingested_at: str
    producer_id: str
    replay_id: uuid.UUID
    payload: dict[str, Any]

    @field_validator("source_timestamp", "ingested_at")
    @classmethod
    def _iso_with_timezone(cls, value: str | None) -> str | None:
        if value is not None and datetime.fromisoformat(value).tzinfo is None:
            raise ValueError("timestamp must include a timezone")
        return value


def build_event(
    event_type: str,
    record: dict[str, Any],
    *,
    payload: dict[str, Any] | None = None,
    producer_id: str,
    replay_id: uuid.UUID,
    ingested_at: str,
) -> Envelope:
    """Wrap one OpenF1 record in the envelope. The ID hashes the raw record; the payload may be its
    normalised form (missing fields filled with null)."""
    event_type = EventType(event_type)
    timestamp_field = TIMESTAMP_FIELD[event_type]
    return Envelope(
        event_id=make_event_id(event_type, record),
        event_type=event_type,
        session_key=record.get("session_key"),
        meeting_key=record.get("meeting_key"),
        driver_number=record.get("driver_number"),
        source_endpoint=SOURCE_ENDPOINT[event_type],
        source_timestamp=record.get(timestamp_field) if timestamp_field else None,
        ingested_at=ingested_at,
        producer_id=producer_id,
        replay_id=replay_id,
        payload=dict(payload if payload is not None else record),
    )
