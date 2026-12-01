"""Event IDs and the event envelope (spec §6.2).

Expected IDs below were computed by hand from the spec's definition,
uuid5(namespace, f"{event_type}:{canonical JSON}"), not with the code under test.
"""

import json
import uuid

import pytest
from pydantic import ValidationError

from app.events import build_event, make_event_id

CAR_RECORD = {"date": "2026-09-26T11:52:25.372000+00:00", "session_key": 11377, "driver_number": 3, "brake": 0,
              "drs": None, "rpm": 11601, "meeting_key": 1295, "speed": 323, "n_gear": 8, "throttle": 100}
CAR_EVENT_ID = uuid.UUID("4a62bb06-b8c0-5997-befb-5f4c04764fde")

SC_RECORD = {"meeting_key": 1295, "session_key": 11377, "date": "2026-09-26T11:58:05+00:00", "driver_number": None,
             "lap_number": 31, "category": "SafetyCar", "flag": None, "scope": None, "sector": None,
             "qualifying_phase": None, "message": "SAFETY CAR DEPLOYED"}
SC_EVENT_ID = uuid.UUID("03ffc3f4-0105-52e1-a178-43ea8ac66695")

GLITCH_RECORD = {"meeting_key": 1295, "session_key": 11377, "date": "2026-09-26T10:31:33+00:00",
                 "driver_number": None, "lap_number": 1, "category": "Other", "flag": None, "scope": None,
                 "sector": None, "qualifying_phase": None,
                 "message": "INCIDENT INVOLVING CAR 6 (HAD) NOTED - FAILING TO FOLLOW RACE DIRECTORS INSTRUCTIONS "
                            "– PRACTICE START INFRINGEMENT (14:20:31)"}

REPLAY_ID = uuid.UUID("00000000-0000-4000-8000-000000000001")
INGESTED_AT = "2026-11-29T00:00:00+00:00"


def build(event_type, record):
    return build_event(event_type, record, producer_id="test-producer", replay_id=REPLAY_ID, ingested_at=INGESTED_AT)


# ------------------------------------------------------------------ event IDs

def test_event_id_follows_the_spec_definition():
    assert make_event_id("car_data", CAR_RECORD) == CAR_EVENT_ID


def test_event_id_does_not_depend_on_key_order():
    reordered = dict(reversed(list(CAR_RECORD.items())))
    assert make_event_id("car_data", reordered) == CAR_EVENT_ID


def test_event_id_changes_when_a_value_changes():
    assert make_event_id("car_data", {**CAR_RECORD, "speed": 324}) != CAR_EVENT_ID


def test_event_id_includes_the_event_type():
    assert make_event_id("weather", CAR_RECORD) != CAR_EVENT_ID


def test_race_control_id_uses_its_key_fields_and_normalised_text():
    assert make_event_id("race_control", SC_RECORD) == SC_EVENT_ID


def test_race_control_id_survives_a_character_glitch_in_the_message():
    # OpenF1 returned this message with "–" in one fetch and "�" in another (verification notes §3.7).
    glitched = {**GLITCH_RECORD, "message": GLITCH_RECORD["message"].replace("–", "�")}
    assert make_event_id("race_control", glitched) == make_event_id("race_control", GLITCH_RECORD)


def test_race_control_id_still_separates_different_messages():
    later = {**SC_RECORD, "message": "SAFETY CAR IN THIS LAP"}
    assert make_event_id("race_control", later) != SC_EVENT_ID


# ------------------------------------------------------------------ envelope

def test_car_data_event_carries_the_record_and_its_keys():
    event = build("car_data", CAR_RECORD)

    assert event.event_id == CAR_EVENT_ID
    assert event.schema_version == 1
    assert (event.session_key, event.meeting_key, event.driver_number) == (11377, 1295, 3)
    assert event.source_endpoint == "car_data"
    assert event.source_timestamp == "2026-09-26T11:52:25.372000+00:00"
    assert event.payload == CAR_RECORD
    assert (event.producer_id, event.replay_id) == ("test-producer", REPLAY_ID)


def test_session_event_has_no_driver_and_uses_date_start():
    record = {"session_key": 11377, "meeting_key": 1295, "session_name": "Race",
              "date_start": "2026-09-26T11:00:00+00:00", "date_end": "2026-09-26T13:00:00+00:00"}
    event = build("session", record)

    assert event.driver_number is None
    assert event.source_endpoint == "sessions"
    assert event.source_timestamp == "2026-09-26T11:00:00+00:00"


def test_lap_event_uses_date_start():
    record = {"session_key": 11377, "meeting_key": 1295, "driver_number": 3, "lap_number": 28,
              "date_start": "2026-09-26T11:52:25.352000+00:00", "lap_duration": 107.37}
    assert build("lap", record).source_timestamp == "2026-09-26T11:52:25.352000+00:00"


def test_stint_event_has_no_source_timestamp():
    record = {"session_key": 11377, "meeting_key": 1295, "driver_number": 63, "stint_number": 1,
              "compound": "MEDIUM", "lap_start": 1, "lap_end": 31, "tyre_age_at_start": 2}
    event = build("stint", record)

    assert event.source_timestamp is None
    assert (event.driver_number, event.source_endpoint) == (63, "stints")


def test_track_wide_race_control_message_has_no_driver():
    event = build("race_control", SC_RECORD)

    assert event.driver_number is None
    assert event.event_id == SC_EVENT_ID


def test_record_without_session_key_is_rejected():
    record = {key: value for key, value in CAR_RECORD.items() if key != "session_key"}
    with pytest.raises((ValueError, ValidationError)):
        build("car_data", record)


def test_unparseable_source_timestamp_is_rejected():
    with pytest.raises((ValueError, ValidationError)):
        build("car_data", {**CAR_RECORD, "date": "not a date"})


def test_timestamp_without_fractional_seconds_is_accepted_unchanged():
    # Race-control dates usually have no fraction (verification notes §3.2).
    assert build("race_control", SC_RECORD).source_timestamp == "2026-09-26T11:58:05+00:00"


def test_payload_can_be_the_normalised_record_while_the_id_hashes_the_raw_one():
    raw = {key: value for key, value in CAR_RECORD.items() if key != "drs"}
    event = build_event("car_data", raw, payload={**raw, "drs": None}, producer_id="test-producer",
                        replay_id=REPLAY_ID, ingested_at=INGESTED_AT)

    assert event.event_id == make_event_id("car_data", raw)
    assert event.event_id != CAR_EVENT_ID
    assert event.payload["drs"] is None


def test_event_serialises_to_plain_json():
    data = json.loads(build("car_data", CAR_RECORD).model_dump_json())

    assert data["event_id"] == str(CAR_EVENT_ID)
    assert data["replay_id"] == str(REPLAY_ID)
    assert data["event_type"] == "car_data"
    assert data["payload"]["speed"] == 323


def test_the_official_classification_is_a_reference_event_without_a_timestamp():
    from app.events import SOURCE_ENDPOINT, TIMESTAMP_FIELD, EventType

    assert SOURCE_ENDPOINT[EventType.SESSION_RESULT] == "session_result"
    assert TIMESTAMP_FIELD[EventType.SESSION_RESULT] is None

