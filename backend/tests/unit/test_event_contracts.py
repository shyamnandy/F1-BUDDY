"""The backend accepts every shared contract sample and rejects malformed events (spec §6.2, §6.4)."""

import copy
import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.schemas.events import CarDataPayload, LapPayload, validate_event

CONTRACTS = Path(__file__).resolve().parents[3] / "contracts" / "events"
SAMPLES = sorted(CONTRACTS.glob("*.json"))


def sample(name):
    return json.loads((CONTRACTS / f"{name}.json").read_text(encoding="utf-8"))


def test_all_nine_event_types_have_a_sample():
    assert [path.stem for path in SAMPLES] == [
        "car_data", "driver", "lap", "pit", "race_control", "session", "session_result", "stint", "weather"]


def test_a_classification_row_from_another_kind_of_session_is_accepted():
    # Races use numbers; OpenF1 also sends "+1 LAP" for lapped cars and lists for qualifying parts.
    sample = json.loads((CONTRACTS / "session_result.json").read_text(encoding="utf-8"))
    sample["payload"].update(gap_to_leader="+1 LAP", duration=[90.1, 89.7, None])
    event = validate_event(sample)
    assert event.payload.gap_to_leader == "+1 LAP" and event.payload.duration == [90.1, 89.7, None]


@pytest.mark.parametrize("path", SAMPLES, ids=lambda path: path.stem)
def test_every_contract_sample_is_accepted(path):
    event = validate_event(json.loads(path.read_text(encoding="utf-8")))
    assert event.event_type == path.stem


def test_payload_is_parsed_into_the_model_for_its_type():
    car = validate_event(sample("car_data"))
    assert isinstance(car.payload, CarDataPayload)
    assert (car.payload.speed, car.payload.n_gear, car.payload.drs) == (323, 8, None)

    lap = validate_event(sample("lap"))
    assert isinstance(lap.payload, LapPayload)
    assert (lap.payload.lap_number, lap.payload.lap_duration) == (28, 107.37)


def test_unknown_payload_fields_are_kept_for_forward_compatibility():
    data = sample("car_data")
    data["payload"]["brake_pressure"] = 12
    assert validate_event(data).payload.model_extra == {"brake_pressure": 12}


def mutated(name, change):
    data = copy.deepcopy(sample(name))
    change(data)
    return data


INVALID = {
    "schema version 2": mutated("car_data", lambda d: d.update(schema_version=2)),
    "unknown event type": mutated("car_data", lambda d: d.update(event_type="location")),
    "event_id not a UUID": mutated("car_data", lambda d: d.update(event_id="abc")),
    "unknown envelope field": mutated("car_data", lambda d: d.update(partition=1)),
    "car_data without date": mutated("car_data", lambda d: d["payload"].pop("date")),
    "car_data with bad date": mutated("car_data", lambda d: d["payload"].update(date="yesterday")),
    "lap without lap_number": mutated("lap", lambda d: d["payload"].pop("lap_number")),
    "speed not a number": mutated("car_data", lambda d: d["payload"].update(speed="fast")),
    "session_key differs from payload": mutated("car_data", lambda d: d.update(session_key=9999)),
    "driver_number differs from payload": mutated("car_data", lambda d: d.update(driver_number=63)),
    "endpoint does not match type": mutated("car_data", lambda d: d.update(source_endpoint="laps")),
    "timestamp without timezone": mutated("car_data", lambda d: d.update(ingested_at="2026-11-29T00:00:00")),
}


@pytest.mark.parametrize("data", INVALID.values(), ids=INVALID.keys())
def test_malformed_events_are_rejected(data):
    with pytest.raises(ValidationError):
        validate_event(data)
