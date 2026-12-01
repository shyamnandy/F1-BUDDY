"""Normalisation (spec §5): missing values are null, never 0; odd values are flagged, never changed."""

from datetime import timedelta

import pytest

from app.normalizer import fill_missing, parse_timestamp, quality_flags

CAR = {"date": "2026-09-26T11:52:25.372000+00:00", "session_key": 11377, "meeting_key": 1295, "driver_number": 3,
       "brake": 0, "drs": None, "rpm": 11601, "speed": 323, "n_gear": 8, "throttle": 100}


def test_timestamp_without_fraction_is_the_same_instant_as_with_zero_fraction():
    assert parse_timestamp("2026-09-26T12:00:13+00:00") == parse_timestamp("2026-09-26T12:00:13.000000+00:00")


def test_timestamp_keeps_microseconds_and_is_utc():
    parsed = parse_timestamp("2026-09-26T11:52:25.372000+00:00")
    assert parsed.microsecond == 372000
    assert parsed.utcoffset() == timedelta(0)


def test_offsets_and_z_suffix_convert_to_utc():
    assert parse_timestamp("2026-09-26T15:52:25+04:00") == parse_timestamp("2026-09-26T11:52:25Z")
    assert parse_timestamp("2026-09-26T15:52:25+04:00").utcoffset() == timedelta(0)


def test_timestamp_without_timezone_is_rejected():
    with pytest.raises(ValueError):
        parse_timestamp("2026-09-26T11:52:25")


def test_missing_fields_become_null_and_zero_stays_zero():
    record = {"date": CAR["date"], "session_key": 11377, "meeting_key": 1295, "driver_number": 3, "speed": 0}

    filled = fill_missing("car_data", record)

    assert filled["speed"] == 0
    assert (filled["brake"], filled["throttle"], filled["rpm"], filled["n_gear"], filled["drs"]) == (None,) * 5
    assert "brake" not in record  # the raw record is not modified


def test_normal_sample_has_no_flags():
    assert quality_flags("car_data", CAR) == set()


def test_placeholders_are_flagged_and_left_unchanged():
    parked = {**CAR, "brake": 104, "throttle": 104, "speed": 0, "rpm": 0, "n_gear": 0}

    assert quality_flags("car_data", parked) == {"brake_placeholder", "throttle_placeholder"}
    assert parked["brake"] == 104


@pytest.mark.parametrize(("field", "value", "flag"), [
    ("n_gear", 72, "n_gear_out_of_range"),
    ("speed", 512, "speed_out_of_range"),
    ("rpm", -5, "rpm_out_of_range"),
    ("brake", 50, "brake_out_of_range"),
    ("throttle", 101, "throttle_out_of_range"),
])
def test_impossible_values_are_flagged(field, value, flag):
    assert quality_flags("car_data", {**CAR, field: value}) == {flag}


def test_missing_values_are_not_flagged():
    assert quality_flags("car_data", {**CAR, "brake": None, "speed": None}) == set()


def test_zero_track_temperature_is_flagged_as_a_placeholder():
    weather = {"date": "2026-09-26T10:11:59.518000+00:00", "session_key": 11377, "track_temperature": 0.0,
               "air_temperature": 26.2}
    assert quality_flags("weather", weather) == {"track_temperature_placeholder"}


def test_session_result_records_get_every_field():
    # The official classification (OpenF1 session_result); a retired car has no position, gap or duration.
    record = {"driver_number": 77, "number_of_laps": 49, "points": 0.0, "dnf": True, "dns": False, "dsq": False,
              "session_key": 11377, "meeting_key": 1295}
    filled = fill_missing("session_result", record)
    assert (filled["position"], filled["gap_to_leader"], filled["duration"]) == (None, None, None)
    assert filled["dnf"] is True and quality_flags("session_result", filled) == set()

