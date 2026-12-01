"""GET /api/sessions/{key}/state: the race at a moment (order, gaps, tyres, flags, weather), on the recorded
session; and the race periods on the session detail."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.main import create_app

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(recorded_race_db):
    with TestClient(create_app(recorded_race_db, ai_client=None)) as test_client:
        yield test_client


def test_the_state_at_lap_30_is_the_order_on_track_before_the_first_safety_car(client):
    s = client.get("/api/sessions/11377/state", params={"lap": 30}).json()
    assert (s["lap"], s["total_laps"], s["race_time_s"]) == (30, 51, 3235.441)
    assert s["moment"].startswith("2026-09-26T11:57:46.15")
    assert s["track_status"]["status"] == "GREEN"
    assert s["track_status"]["message"]["message"] == "YELLOW IN TRACK SECTOR 6"
    w = s["weather"]
    assert (w["air_temperature_c"], w["track_temperature_c"], w["rainfall"], w["wind_direction_deg"]) == (
        26.4, 42.8, False, 209)
    top = [(o["acronym"], o["behind_leader_s"], o["compound"], o["tyre_age_laps"], o["stops"]) for o in s["order"][:4]]
    assert top == [("RUS", 0.0, "MEDIUM", 32, 0), ("PIA", 11.548, "SOFT", 30, 0),
                   ("VER", 12.625, "MEDIUM", 30, 0), ("HAD", 13.257, "SOFT", 30, 0)]
    assert s["order"][2]["behind_car_ahead_s"] == 1.077 and s["order"][0]["team_colour"]
    assert [(o["acronym"], o["position"], o["laps_completed"], o["retired"]) for o in s["order"][-3:]] == [
        ("ALB", 20, 29, True), ("ALO", 21, 20, True), ("STR", 22, 7, True)]
    assert s["fastest_lap"] == {"driver_number": 63, "acronym": "RUS", "lap": 30, "time_s": 106.937}
    assert "penalties" in s["provenance"]["order"]


def test_a_safety_car_lap_shows_sc_and_counts_the_stops(client):
    s = client.get("/api/sessions/11377/state", params={"lap": 33}).json()
    assert s["track_status"]["status"] == "SC"
    assert [(o["acronym"], o["behind_leader_s"], o["compound"], o["tyre_age_laps"], o["stops"])
            for o in s["order"][:2]] == [("RUS", 0.0, "SOFT", 2, 1), ("PIA", 0.709, "MEDIUM", 2, 1)]


def test_the_default_is_the_final_lap_with_the_chequered_flag(client):
    s = client.get("/api/sessions/11377/state").json()
    assert (s["lap"], s["track_status"]["status"]) == (51, "CHEQUERED")
    # The pit-lane pass under the second Safety Car (lap 36) split every stint but wasn't a stop.
    assert [(o["acronym"], o["behind_leader_s"], o["stops"]) for o in s["order"][:2]] == [
        ("RUS", 0.0, 1), ("VER", 0.316, 1)]
    bottas = next(o for o in s["order"] if o["acronym"] == "BOT")
    assert (bottas["laps_completed"], bottas["retired"]) == (49, True)
    assert (s["fastest_lap"]["lap"], s["fastest_lap"]["time_s"]) == (49, 104.916)


def test_a_replay_clock_time_resolves_to_the_leaders_lap(client):
    s = client.get("/api/sessions/11377/state", params={"at": "2026-09-26T12:06:30Z"}).json()
    assert (s["lap"], s["track_status"]["status"], s["race_time_s"]) == (33, "SC", 3759.289)
    assert s["weather"]["date"].startswith("2026-09-26T12:05:59")


def test_before_the_first_lap_is_complete_the_order_is_empty(client):
    s = client.get("/api/sessions/11377/state", params={"at": "2026-09-26T11:04:30Z"}).json()
    assert (s["lap"], s["order"], s["fastest_lap"]) == (0, [], None)


@pytest.mark.parametrize("params", [{"lap": 0}, {"lap": 60}, {"lap": 30, "at": "2026-09-26T12:00:00Z"},
                                    {"at": "yesterday"}])
def test_bad_moments_are_refused(client, params):
    response = client.get("/api/sessions/11377/state", params=params)
    assert response.status_code == 422 and response.json()["error"]["code"] == "validation_error"


def test_a_time_without_a_timezone_is_refused(client):
    response = client.get("/api/sessions/11377/state", params={"at": "2026-09-26T12:06:30"})
    assert response.status_code == 422 and "timezone" in response.json()["error"]["message"]


def test_a_lap_too_far_names_the_last_lap(client):
    response = client.get("/api/sessions/11377/state", params={"lap": 60})
    assert "beyond the last lap (51)" in response.json()["error"]["message"]


def test_an_unknown_session_is_not_found(client):
    assert client.get("/api/sessions/424242/state").status_code == 404


def test_the_session_lists_its_safety_car_laps_for_the_slider(client):
    assert client.get("/api/sessions/11377").json()["periods"] == [
        {"period_type": "SC", "start_lap": 31, "end_lap": 35}, {"period_type": "SC", "start_lap": 36, "end_lap": 38}]


def test_a_session_without_laps_answers_lap_zero(migrated_database):  # Review Focus 2
    with psycopg.connect(migrated_database, autocommit=True) as conn:
        conn.execute("INSERT INTO sessions (session_key, year) VALUES (1, 2026)")
    with TestClient(create_app(migrated_database, ai_client=None)) as client:
        s = client.get("/api/sessions/1/state").json()
    assert (s["lap"], s["total_laps"], s["order"], s["weather"], s["moment"]) == (0, 0, [], None, None)
    assert s["track_status"] == {"status": "GREEN", "message": None}
