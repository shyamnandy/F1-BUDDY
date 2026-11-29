"""Read endpoints of the walking skeleton (spec §12), against a database filled through the real consumer."""

import os
import uuid
from datetime import datetime, timedelta

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import make_conninfo
from psycopg_pool import ConnectionPool

from app.database.migrate import apply_migrations
from app.kafka.message_handler import BatchProcessor
from app.main import create_app
from events_factory import car_events, event, load, messages, reference_events

pytestmark = pytest.mark.integration



@pytest.fixture(scope="module")
def seeded():
    """One database per module: Baku reference data plus VER and RUS car data, persisted by the consumer."""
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
    with TestClient(create_app(seeded, cors_origins=["http://localhost:5173"])) as test_client:
        yield test_client


def error_code(response):
    return response.json()["error"]["code"]


# ------------------------------------------------------------------ sessions, drivers, laps

def test_sessions_list_shows_what_is_in_the_database(client):
    body = client.get("/api/sessions").json()

    assert body["total"] == 1
    session = body["items"][0]
    assert (session["session_key"], session["session_name"], session["location"], session["year"]) == (
        11377, "Race", "Baku", 2026)


def test_session_detail_has_its_stats(client):
    body = client.get("/api/sessions/11377").json()

    assert (body["laps"], body["drivers"]) == (51, 22)
    assert body["telemetry_samples"] == 2 * 2446
    assert body["telemetry_from"].startswith("2026-09-26T11:52:25.372")


def test_unknown_session_is_a_404_in_the_error_envelope(client):
    response = client.get("/api/sessions/99999")

    assert response.status_code == 404
    assert error_code(response) == "not_found"
    assert "99999" in response.json()["error"]["message"]


def test_drivers_come_with_team_colours_in_number_order(client):
    drivers = client.get("/api/sessions/11377/drivers").json()

    assert len(drivers) == 22
    assert [d["driver_number"] for d in drivers] == sorted(d["driver_number"] for d in drivers)
    verstappen = next(d for d in drivers if d["driver_number"] == 3)
    assert (verstappen["name_acronym"], verstappen["team_name"], verstappen["team_colour"]) == (
        "VER", "Red Bull Racing", "4781D7")


def test_laps_for_one_driver_in_order(client):
    laps = client.get("/api/sessions/11377/laps", params={"driver_number": 3}).json()

    assert [lap["lap_number"] for lap in laps] == list(range(1, 52))
    lap_28 = laps[27]
    assert (lap_28["lap_duration"], lap_28["is_pit_out_lap"]) == (107.37, False)


# ------------------------------------------------------------------ telemetry

def fixture_samples(driver, start, end):
    return [r for r in load(f"car_data_{driver}.json") if start <= datetime.fromisoformat(r["date"]) < end]


def test_a_lap_returns_exactly_its_samples_in_time_order(client):
    laps = {lap["lap_number"]: lap for lap in client.get("/api/sessions/11377/laps", params={"driver_number": 3}).json()}
    start, end = (datetime.fromisoformat(laps[n]["date_start"]) for n in (28, 29))
    expected = fixture_samples(3, start, end)

    body = client.get("/api/telemetry", params={"session_key": 11377, "driver_number": 3, "lap_number": 28}).json()

    assert (body["total_points"], body["downsampled"]) == (len(expected), False)
    assert 380 < len(expected) < 420  # a 107.37 s lap at about 3.7 samples/s
    assert [p["speed"] for p in body["points"]] == [r["speed"] for r in expected]
    assert datetime.fromisoformat(body["points"][0]["date"]) >= start


def test_a_time_window_is_returned_and_capped_at_the_replay_clock(client):
    params = {"session_key": 11377, "driver_number": 63, "start": "2026-09-26T11:55:00Z", "end": "2026-09-26T12:00:00Z"}
    full = client.get("/api/telemetry", params=params).json()
    capped = client.get("/api/telemetry", params={**params, "until": "2026-09-26T11:56:00Z"}).json()

    start = datetime.fromisoformat("2026-09-26T11:55:00+00:00")
    assert full["total_points"] == len(fixture_samples(63, start, start + timedelta(minutes=5)))
    assert capped["total_points"] == len(fixture_samples(63, start, start + timedelta(minutes=1, microseconds=1)))
    assert all(p["date"] <= "2026-09-26T11:56:00+00:00" for p in capped["points"])


def test_large_responses_are_downsampled_keeping_the_ends(client):
    params = {"session_key": 11377, "driver_number": 3, "start": "2026-09-26T11:52:25.352Z",
              "end": "2026-09-26T12:02:25.352Z", "max_points": 100}
    body = client.get("/api/telemetry", params=params).json()

    assert body["downsampled"] is True
    assert len(body["points"]) == 100 and body["total_points"] > 2000
    assert body["points"][0]["date"].startswith("2026-09-26T11:52:25.372")


@pytest.mark.parametrize("params", [
    {"start": "2026-09-26T11:00:00Z", "end": "2026-09-26T11:10:01Z"},              # longer than 10 minutes
    {"start": "2026-09-26T11:05:00Z", "end": "2026-09-26T11:00:00Z"},              # end before start
    {},                                                                             # neither lap nor window
    {"lap_number": 28, "start": "2026-09-26T11:00:00Z", "end": "2026-09-26T11:01:00Z"},  # both
    {"lap_number": 28, "max_points": 5000},                                         # above the 2,000-point cap
], ids=["over-10-min", "reversed", "unbounded", "lap-and-window", "too-many-points"])
def test_unbounded_or_invalid_telemetry_queries_are_rejected(client, params):
    response = client.get("/api/telemetry", params={"session_key": 11377, "driver_number": 3, **params})

    assert response.status_code == 422
    assert error_code(response) == "validation_error"


def test_unknown_lap_is_a_404(client):
    response = client.get("/api/telemetry", params={"session_key": 11377, "driver_number": 3, "lap_number": 99})
    assert (response.status_code, error_code(response)) == (404, "not_found")


def test_placeholder_values_reach_the_chart_as_missing(seeded):
    sample = car_events(3, count=1)[0]
    parked = event("car_data", {**sample["payload"], "date": "2026-09-26T13:30:00+00:00", "brake": 104,
                                "throttle": 104, "n_gear": 72})
    with ConnectionPool(seeded, min_size=1, max_size=1, open=True) as pool:
        BatchProcessor(pool).process(messages([parked]))

    with TestClient(create_app(seeded)) as fresh:
        body = fresh.get("/api/telemetry", params={"session_key": 11377, "driver_number": 3,
                                                   "start": "2026-09-26T13:29:00Z", "end": "2026-09-26T13:31:00Z"}).json()

    assert body["placeholder_samples"] == 1
    point = body["points"][0]
    assert (point["brake"], point["throttle"], point["n_gear"], point["speed"]) == (None, None, None, sample["payload"]["speed"])


# ------------------------------------------------------------------ replay status

def test_replay_status_brings_producer_consumer_and_progress_together(seeded):
    replay_id = uuid.uuid4()
    with psycopg.connect(seeded, autocommit=True) as conn:
        conn.execute("INSERT INTO producer_status (producer_id, mode, state, active_replay_id, last_heartbeat) "
                     "VALUES ('p', 'worker', 'RUNNING', %s, now())", (replay_id,))
        conn.execute("INSERT INTO producer_runs (replay_id, producer_id, session_key, status, mode, requested_speed, "
                     "effective_speed, events_published) VALUES (%s, 'p', 11377, 'RUNNING', 'paced', 3, 2.99, 5000)",
                     (replay_id,))
        conn.execute("INSERT INTO replay_checkpoints (replay_id, phase, window_end, windows_completed, events_published) "
                     "VALUES (%s, 'car_data', '2026-09-26T11:57:25.352Z', 1, 5000)", (replay_id,))
        conn.execute("INSERT INTO replay_progress (replay_id, topic, kafka_partition, latest_source_timestamp, processed, "
                     "inserted, duplicates, placeholders) VALUES (%s, 'f1.telemetry.raw', 0, '2026-09-26T11:58:00Z', 3000, "
                     "2990, 10, 2), (%s, 'f1.telemetry.raw', 1, '2026-09-26T11:57:30Z', 1500, 1500, 0, 0), "
                     "(%s, 'f1.session.reference', 1, '2026-09-26T13:00:00Z', 1409, 1409, 0, 0)",
                     (replay_id, replay_id, replay_id))
        conn.execute("INSERT INTO consumer_status (consumer_id, last_poll, broker_connected, processed_total, failed_total, "
                     "partition_lag) VALUES ('c', now(), true, 5909, 0, '{\"f1.telemetry.raw[0]\": 12}')")

    with TestClient(create_app(seeded)) as fresh:
        body = fresh.get("/api/replay/status").json()

    assert body["producer"]["alive"] and body["producer"]["state"] == "RUNNING"
    assert (body["run"]["replay_id"], body["run"]["effective_speed"], body["run"]["events_published"]) == (
        str(replay_id), 2.99, 5000)
    assert body["checkpoint"]["windows_completed"] == 1
    assert (body["progress"]["processed"], body["progress"]["inserted"], body["progress"]["duplicates"]) == (5909, 5899, 10)
    # The replay clock is the slowest telemetry partition, so charts never run ahead of stored data.
    assert body["replay_clock"].startswith("2026-09-26T11:57:30")
    assert body["consumer"]["alive"] and body["consumer"]["lag"] == {"f1.telemetry.raw[0]": 12}


# ------------------------------------------------------------------ conventions

def test_every_response_carries_a_request_id(client):
    assert client.get("/api/sessions", headers={"X-Request-ID": "abc123"}).headers["X-Request-ID"] == "abc123"
    assert len(client.get("/api/sessions").headers["X-Request-ID"]) >= 16


def test_cors_allows_only_listed_origins(client):
    allowed = client.options("/api/sessions", headers={"Origin": "http://localhost:5173",
                                                       "Access-Control-Request-Method": "GET"})
    other = client.options("/api/sessions", headers={"Origin": "https://evil.example",
                                                     "Access-Control-Request-Method": "GET"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert "access-control-allow-origin" not in other.headers


def test_unknown_paths_use_the_error_envelope(client):
    response = client.get("/api/nope")
    assert (response.status_code, error_code(response)) == (404, "not_found")
