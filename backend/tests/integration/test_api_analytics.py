"""Analytics endpoints (spec §12) on a database filled through the real consumer.

Expected values were read off the fixture files by hand (laps.json, stints.json, weather.json, pit.json).
The seeded car data covers VER and RUS from 11:52:25 to 12:03:17 (laps 28-32), so only laps 28-30 of each
are clean: the other laps lack complete telemetry or fall in a Safety Car period.
"""

import os
import uuid

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import make_conninfo
from psycopg_pool import ConnectionPool

from app.database.migrate import apply_migrations
from app.kafka.message_handler import BatchProcessor
from app.main import create_app
from events_factory import car_events, messages, reference_events

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def seeded():
    admin_url = os.environ.get("TEST_DATABASE_URL") or pytest.fail("TEST_DATABASE_URL is not set")
    name = f"test_{uuid.uuid4().hex[:12]}"
    with psycopg.connect(admin_url, autocommit=True) as conn:
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
    url = make_conninfo(admin_url, dbname=name)
    try:
        apply_migrations(url)
        with ConnectionPool(url, min_size=1, max_size=2, open=True) as pool:
            processor = BatchProcessor(pool)
            batch = messages(reference_events(), topic="f1.session.reference")
            batch += messages(car_events(3) + car_events(63), topic="f1.telemetry.raw")
            for i in range(0, len(batch), 500):
                assert processor.process(batch[i:i + 500]).dead_letters == []
        yield url
    finally:
        with psycopg.connect(admin_url, autocommit=True) as conn:
            conn.execute(sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(name)))


@pytest.fixture(scope="module")
def client(seeded):
    with TestClient(create_app(seeded)) as test_client:
        yield test_client


def get(client, path, **params):
    return client.get(path, params=params)


# ------------------------------------------------------------------ laps with reasons

def test_every_lap_carries_its_classification(client):
    laps = {lap["lap_number"]: lap for lap in get(client, "/api/sessions/11377/laps", driver_number=3).json()}

    assert laps[1]["reasons"] == ["lap_1"]
    assert laps[31]["reasons"] == ["in_lap", "race_period:SC"]
    assert laps[20]["reasons"] == ["telemetry_incomplete"]  # no car data seeded for lap 20
    assert laps[28]["clean"] is True and laps[28]["max_gap_s"] < 2.5


def test_clean_only_returns_just_the_clean_laps(client):
    laps = get(client, "/api/sessions/11377/laps", driver_number=3, clean_only=True).json()
    assert [lap["lap_number"] for lap in laps] == [28, 29, 30]


# ------------------------------------------------------------------ lap analysis

def test_lap_analysis_measures_one_lap(client):
    body = get(client, "/api/analytics/lap-analysis", session_key=11377, driver_number=3, lap_number=28).json()

    assert body["lap"]["lap_duration"] == 107.37
    assert body["lap"]["conditions"] == {"compound": "MEDIUM", "tyre_age_laps": 27, "track_temperature_c": 43.6}
    assert len(body["zones"]) == 9
    assert 0.5 < body["full_throttle_share"] < 0.9
    assert 300 < body["max_speed_kmh"] < 360
    assert len(body["trace"]["distance_m"]) <= 2000
    assert body["resolution_m"] > 15


def test_lap_analysis_reports_the_stints_clean_lap_trend(client):
    stint = get(client, "/api/analytics/lap-analysis", session_key=11377, driver_number=3, lap_number=28).json()["stint"]

    # Clean laps in stint 1: 28-30 (107.370, 107.307, 107.290). Sample std 0.042 s; MAD 0.017 s;
    # pairwise slopes -0.063, -0.040, -0.017 s/lap -> Theil-Sen -0.040 s/lap.
    assert (stint["compound"], stint["clean_laps"]) == ("MEDIUM", [28, 29, 30])
    assert stint["consistency"] == {"laps": 3, "std_s": 0.042, "mad_s": 0.017}
    assert stint["degradation_s_per_lap"] == pytest.approx(-0.04)
    assert "fuel" in stint["note"]


# ------------------------------------------------------------------ driver comparison

def test_same_lap_comparison(client):
    body = get(client, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63,
               mode="same_lap", laps="28").json()

    assert body["lap_delta_s"] == 0.365
    assert (body["laps"]["a"]["lap_number"], body["laps"]["b"]["lap_number"]) == (28, 28)
    assert len(body["zones"]) == 9


def test_fastest_clean_picks_each_drivers_best_clean_lap(client):
    # Clean laps 28-30: VER fastest is lap 30 (107.290); RUS fastest is lap 30 (106.937).
    body = get(client, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63).json()
    assert (body["laps"]["a"]["lap_number"], body["laps"]["b"]["lap_number"]) == (30, 30)
    assert body["lap_delta_s"] == 0.353


def test_zones_get_turn_numbers_once_circuit_data_is_loaded(seeded):
    with psycopg.connect(seeded, autocommit=True) as conn:
        conn.execute("INSERT INTO circuit_corners (circuit_key, year, corner_number, letter, distance_m, track_length_m, "
                     "source) VALUES (144, 2026, 1, '', 296.4, 5993.0, 'test'), (144, 2026, 2, '', 635.8, 5993.0, 'test'), "
                     "(144, 2026, 3, '', 1499.7, 5993.0, 'test')")
    try:
        with TestClient(create_app(seeded)) as fresh:
            body = get(fresh, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63,
                       mode="same_lap", laps="28").json()
        assert [z["label"] for z in body["zones"][:4]] == ["Turn 1", "Turn 2", "Turn 3", "Zone 4"]
        assert any("circuit data" in note for note in body["limitations"])
    finally:
        with psycopg.connect(seeded, autocommit=True) as conn:
            conn.execute("DELETE FROM circuit_corners")


@pytest.mark.parametrize(("params", "status"), [
    ({"session_key": 99999, "driver_a": 3, "driver_b": 63}, 404),
    ({"session_key": 11377, "driver_a": 3, "driver_b": 99}, 404),
    ({"session_key": 11377, "driver_a": 3, "driver_b": 63, "mode": "fastest"}, 422),
    ({"session_key": 11377, "driver_a": 3, "driver_b": 63, "mode": "same_lap"}, 422),
    ({"session_key": 11377, "driver_a": 3, "driver_b": 63, "mode": "same_lap", "laps": "20"}, 422),  # no telemetry
])
def test_comparisons_that_cannot_be_made_say_why(client, params, status):
    response = get(client, "/api/analytics/driver-comparison", **params)
    assert response.status_code == status
    assert response.json()["error"]["message"]


# ------------------------------------------------------------------ live mode: up_to_lap (live demo redesign §7.4)

def test_a_comparison_up_to_a_lap_picks_laps_run_so_far(client):
    # Clean laps 28-30; fastest of all is lap 30 for both, so a cut at 29 must pick from 28-29.
    body = get(client, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63,
               up_to_lap=29).json()
    assert body["laps"]["a"]["lap_number"] <= 29 and body["laps"]["b"]["lap_number"] <= 29


def test_a_same_lap_comparison_after_the_cutoff_says_the_lap_hasnt_been_run(client):
    response = get(client, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63,
                   mode="same_lap", laps="30", up_to_lap=29)
    assert response.status_code == 422
    assert response.json()["error"]["message"] == "Lap 30 hasn't been run yet."


def test_a_median_comparison_range_starting_after_the_cutoff_says_so(client):
    response = get(client, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63,
                   mode="median_clean", laps="30-40", up_to_lap=29)
    assert response.status_code == 422
    assert response.json()["error"]["message"] == "Lap 30 hasn't been run yet."


def test_a_comparison_without_a_cutoff_is_unchanged(client):
    body = get(client, "/api/analytics/driver-comparison", session_key=11377, driver_a=3, driver_b=63).json()
    assert (body["laps"]["a"]["lap_number"], body["laps"]["b"]["lap_number"], body["lap_delta_s"]) == (30, 30, 0.353)


# ------------------------------------------------------------------ race events

def test_race_events_report_each_safety_car_and_are_stored(client, seeded):
    events = get(client, "/api/analytics/race-events", session_key=11377).json()["events"]

    assert [(e["period_type"], e["start_lap"], e["end_lap"]) for e in events] == [("SC", 31, 35), ("SC", 36, 38)]
    ver = next(d for d in events[0]["drivers"] if d["driver_number"] == 3)
    assert (ver["laps_before"], ver["median_before_s"]) == ([28, 29, 30], 107.307)
    assert ver["laps_after"] == []  # nothing after the restart has complete telemetry in this database
    assert (len(events[0]["pit_stops"]), len(events[1]["pit_stops"])) == (18, 16)
    with psycopg.connect(seeded) as conn:
        assert conn.execute("SELECT count(*) FROM race_periods WHERE session_key = 11377").fetchone() == (2,)
