"""The worker (spec §7.3): commands from producer_commands drive replays; heartbeat; startup recovery."""

import threading
import uuid
from datetime import timedelta

import psycopg
import pytest

from app.main import Worker
from app.run_repository import RunRepository
from fixture_source import SINCE, UNTIL, FixtureFetcher, RecordingPublisher, car_rows

pytestmark = pytest.mark.integration

START_ARGS = ('{"session_key": 11377, "mode": "%s", "speed": 1, "drivers": [3, 63], '
              '"from": "2026-09-26T11:52:25.352+00:00", "until": "2026-09-26T12:02:25.352+00:00"}')


def make_worker(pool, publisher=None, sleep=None):
    return Worker(pool=pool, fetcher=FixtureFetcher(), publisher=publisher or RecordingPublisher(),
                  producer_id="producer-test", topic_telemetry="t", topic_reference="r",
                  window_seconds=300, max_msgs_per_s=100_000, sleep=sleep or (lambda s: None))


def send(database_url, command, args="{}"):
    with psycopg.connect(database_url, autocommit=True) as conn:
        return conn.execute("INSERT INTO producer_commands (command, args) VALUES (%s, %s::jsonb) RETURNING id",
                            (command, args)).fetchone()[0]


def outcome(database_url, command_id):
    with psycopg.connect(database_url) as conn:
        return conn.execute("SELECT status, result, error FROM producer_commands WHERE id = %s",
                            (command_id,)).fetchone()


def test_a_start_command_runs_a_replay_to_completion(pool, database_url):
    publisher = RecordingPublisher()
    worker = make_worker(pool, publisher)
    command = send(database_url, "start", START_ARGS % "backfill")

    worker.tick()
    worker.join(timeout=30)

    status, result, error = outcome(database_url, command)
    assert (status, error) == ("accepted", None)
    assert result["effective_speed"] == 1.0
    run = RunRepository(pool).get(uuid.UUID(result["replay_id"]))
    assert (run.status, run.drivers, run.range_start, run.range_end) == ("COMPLETED", [3, 63], SINCE, UNTIL)
    assert len(publisher.on("t")) == len(car_rows(3)) + len(car_rows(63))


def test_a_second_start_is_rejected_while_a_replay_is_active_and_stop_ends_it(pool, database_url):
    release = threading.Event()
    worker = make_worker(pool, sleep=lambda seconds: release.wait(0.01))  # paced replay crawls until released
    first = send(database_url, "start", START_ARGS % "paced")
    worker.tick()

    second = send(database_url, "start", START_ARGS % "backfill")
    worker.tick()
    stop = send(database_url, "stop")
    worker.tick()
    release.set()
    worker.join(timeout=30)

    assert outcome(database_url, second)[::2] == ("rejected", "a replay is already active")
    assert outcome(database_url, stop)[0] == "accepted"
    replay_id = uuid.UUID(outcome(database_url, first)[1]["replay_id"])
    assert RunRepository(pool).get(replay_id).status == "STOPPED"


def test_pause_resume_and_stop_are_rejected_when_nothing_is_running(pool, database_url):
    worker = make_worker(pool)
    commands = [send(database_url, name) for name in ("pause", "stop", "resume")]
    for _ in commands:
        worker.tick()

    assert [outcome(database_url, c)[0] for c in commands] == ["rejected"] * 3


def test_invalid_start_arguments_are_rejected_with_the_reason(pool, database_url):
    command = send(database_url, "start", '{"session_key": 11377, "mode": "turbo"}')
    make_worker(pool).tick()

    status, _, error = outcome(database_url, command)
    assert status == "rejected" and "mode" in error


def test_resume_restarts_an_interrupted_run_from_its_checkpoint(pool, database_url):
    runs = RunRepository(pool)
    replay_id = uuid.uuid4()
    runs.create(replay_id=replay_id, producer_id="producer-test", session_key=11377, mode="backfill",
                requested_speed=1.0, effective_speed=1.0, drivers=[3, 63], range_start=SINCE, range_end=UNTIL)
    runs.save_checkpoint(replay_id, phase="car_data", window_end=SINCE + timedelta(minutes=5), windows_completed=1,
                         events_published=0)
    runs.set_status(replay_id, "INTERRUPTED")
    publisher = RecordingPublisher()
    worker = make_worker(pool, publisher)

    command = send(database_url, "resume", f'{{"replay_id": "{replay_id}"}}')
    worker.tick()
    worker.join(timeout=30)

    assert outcome(database_url, command)[0] == "accepted"
    assert runs.get(replay_id).status == "COMPLETED"
    assert publisher.on("r") == []
    assert 0 < len(publisher.on("t")) < len(car_rows(3)) + len(car_rows(63))


def test_startup_marks_only_its_own_abandoned_runs_interrupted(pool):
    runs = RunRepository(pool)
    own = uuid.uuid4()
    runs.create(replay_id=own, producer_id="producer-test", session_key=11377, mode="backfill",
                requested_speed=1.0, effective_speed=1.0, drivers=None, range_start=None, range_end=None)
    runs.set_status(own, "RUNNING")

    make_worker(pool).startup()

    assert runs.get(own).status == "INTERRUPTED"


def test_tick_expires_stale_commands_and_writes_a_heartbeat(pool, database_url):
    with psycopg.connect(database_url, autocommit=True) as conn:
        stale = conn.execute("INSERT INTO producer_commands (command, created_at) "
                             "VALUES ('start', now() - interval '2 minutes') RETURNING id").fetchone()[0]

    make_worker(pool).tick()

    assert outcome(database_url, stale)[0] == "expired"
    with psycopg.connect(database_url) as conn:
        assert conn.execute("SELECT producer_id, mode, state FROM producer_status").fetchall() == [
            ("producer-test", "worker", "idle")]
