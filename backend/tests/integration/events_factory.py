"""Builds Kafka events and messages from the real recorded OpenF1 data, as the producer would."""

import json
import uuid
from pathlib import Path

from app.kafka.message_handler import Message

FIXTURES = Path(__file__).resolve().parents[3] / "fixtures" / "openf1" / "11377"
REPLAY_ID = uuid.UUID("00000000-0000-4000-8000-0000000000aa")
TEST_NAMESPACE = uuid.UUID("5f0c8a1e-6f4b-4c39-9a63-2a1f0b7f3c11")
ENDPOINT = {"car_data": "car_data", "session": "sessions", "driver": "drivers", "lap": "laps", "stint": "stints",
            "pit": "pit", "race_control": "race_control", "weather": "weather", "session_result": "session_result"}
TIMESTAMP_FIELD = {"car_data": "date", "session": "date_start", "driver": None, "lap": "date_start", "stint": None,
                   "pit": "date", "race_control": "date", "weather": "date", "session_result": None}
FILE_TYPE = {"sessions.json": "session", "drivers.json": "driver", "laps.json": "lap", "stints.json": "stint",
             "pit.json": "pit", "race_control.json": "race_control", "weather.json": "weather",
             "session_result.json": "session_result"}


def load(name):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def event(event_type, record, replay_id=REPLAY_ID):
    ts_field = TIMESTAMP_FIELD[event_type]
    return {
        "event_id": str(uuid.uuid5(TEST_NAMESPACE, event_type + json.dumps(record, sort_keys=True))),
        "schema_version": 1,
        "event_type": event_type,
        "session_key": record["session_key"],
        "meeting_key": record["meeting_key"],
        "driver_number": record.get("driver_number"),
        "source_endpoint": ENDPOINT[event_type],
        "source_timestamp": record.get(ts_field) if ts_field else None,
        "ingested_at": "2026-11-30T00:00:00+00:00",
        "producer_id": "test",
        "replay_id": str(replay_id),
        "payload": record,
    }


def messages(events, topic="f1.telemetry.raw", partition=0, first_offset=0):
    return [Message(topic=topic, partition=partition, offset=first_offset + i, key=b"11377",
                    value=json.dumps(e).encode()) for i, e in enumerate(events)]


def car_events(driver=3, count=None):
    rows = load(f"car_data_{driver}.json")
    return [event("car_data", row) for row in rows[:count]]


def reference_events():
    return [event(event_type, record) for name, event_type in FILE_TYPE.items() for record in load(name)]
