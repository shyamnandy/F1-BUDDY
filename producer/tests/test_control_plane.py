"""Replay runs, checkpoints, the command queue and the heartbeat, on a real Postgres (spec §7)."""

import uuid
from datetime import datetime, timezone

import psycopg
import pytest

from app.command_queue import CommandQueue
from app.run_repository import ActiveRunExists, RunRepository

pytestmark = pytest.mark.integration

WINDOW_END = datetime(2026, 9, 26, 11, 5, tzinfo=timezone.utc)


def new_run(runs, **overrides):
    args = {"replay_id": uuid.uuid4(), "producer_id": "producer-test", "session_key": 11377, "mode": "backfill",
            "requested_speed": 1.0,
            "effective_speed": 1.0, "drivers": [3, 63], "range_start": None, "range_end": None, **overrides}
    runs.create(**args)
    return args["replay_id"]


# ------------------------------------------------------------------ runs and checkpoints

def test_a_new_run_starts_and_a_second_active_run_is_refused(pool):
    runs = RunRepository(pool)
    first = new_run(runs)

    assert runs.get(first).status == "STARTING"
    with pytest.raises(ActiveRunExists):
        new_run(runs)


def test_finished_runs_do_not_block_a_new_one(pool):
    runs = RunRepository(pool)
    runs.set_status(new_run(runs), "COMPLETED")
    new_run(runs)


def test_status_changes_stamp_start_and_finish_times(pool):
    runs = RunRepository(pool)
    replay_id = new_run(runs)

    runs.set_status(replay_id, "RUNNING")
    started = runs.get(replay_id).started_at
    runs.set_status(replay_id, "PAUSED")
    runs.set_status(replay_id, "RUNNING")
    assert runs.get(replay_id).started_at == started and started is not None

    runs.set_status(replay_id, "FAILED", error="broker down")
    run = runs.get(replay_id)
    assert (run.status, run.error) == ("FAILED", "broker down")
    assert run.finished_at is not None


def test_checkpoint_records_progress_and_the_run_total(pool):
    runs = RunRepository(pool)
    replay_id = new_run(runs)

    assert runs.checkpoint(replay_id) is None
    runs.save_checkpoint(replay_id, phase="car_data", window_end=WINDOW_END, windows_completed=1, events_published=2000)
    runs.save_checkpoint(replay_id, phase="car_data", window_end=WINDOW_END.replace(minute=10),
                         windows_completed=2, events_published=4100)

    checkpoint = runs.checkpoint(replay_id)
    assert (checkpoint.window_end, checkpoint.windows_completed, checkpoint.events_published) == (
        WINDOW_END.replace(minute=10), 2, 4100)
    assert runs.get(replay_id).events_published == 4100


def test_runs_left_active_by_a_dead_process_become_interrupted(pool):
    runs = RunRepository(pool)
    done = new_run(runs)
    runs.set_status(done, "COMPLETED")
    stuck = new_run(runs)
    runs.set_status(stuck, "RUNNING")

    assert runs.mark_interrupted("producer-test") == [stuck]
    assert (runs.get(stuck).status, runs.get(done).status) == ("INTERRUPTED", "COMPLETED")


def test_a_restarting_worker_leaves_another_producers_active_run_alone(pool):
    runs = RunRepository(pool)
    laptop = new_run(runs, producer_id="producer-laptop")
    runs.set_status(laptop, "RUNNING")

    assert runs.mark_interrupted("producer-render") == []
    assert runs.get(laptop).status == "RUNNING"


def test_an_interrupted_run_restarts_under_the_same_id_unless_another_is_active(pool):
    runs = RunRepository(pool)
    old = new_run(runs)
    runs.set_status(old, "INTERRUPTED")

    runs.restart(old)
    assert runs.get(old).status == "STARTING"

    runs.set_status(old, "STOPPED")
    other = new_run(runs)
    with pytest.raises(ActiveRunExists):
        runs.restart(old)
    runs.set_status(other, "COMPLETED")
    assert runs.latest_resumable().replay_id == old


# ------------------------------------------------------------------ command queue

def insert_command(database_url, command, args="{}", age_seconds=0):
    with psycopg.connect(database_url, autocommit=True) as conn:
        return conn.execute(
            "INSERT INTO producer_commands (command, args, created_at) "
            "VALUES (%s, %s::jsonb, now() - make_interval(secs => %s)) RETURNING id",
            (command, args, age_seconds)).fetchone()[0]


def command_row(database_url, command_id):
    with psycopg.connect(database_url) as conn:
        return conn.execute("SELECT status, result, error, claimed_at, finished_at FROM producer_commands "
                            "WHERE id = %s", (command_id,)).fetchone()


def test_oldest_pending_command_is_handled_first_and_its_result_recorded(pool, database_url):
    first = insert_command(database_url, "start", '{"session_key": 11377}', age_seconds=5)
    insert_command(database_url, "stop")
    queue = CommandQueue(pool)

    handled = queue.process_next(lambda cmd: ("accepted", {"replay_id": "r1", "effective_speed": 1.0}, None))

    assert (handled.id, handled.command, handled.args) == (first, "start", {"session_key": 11377})
    status, result, error, claimed_at, finished_at = command_row(database_url, first)
    assert (status, result, error) == ("accepted", {"replay_id": "r1", "effective_speed": 1.0}, None)
    assert claimed_at is not None and finished_at is not None


def test_a_rejection_keeps_its_reason(pool, database_url):
    command_id = insert_command(database_url, "start")
    CommandQueue(pool).process_next(lambda cmd: ("rejected", None, "a replay is already active"))

    assert command_row(database_url, command_id)[:3] == ("rejected", None, "a replay is already active")


def test_a_command_locked_by_another_worker_is_skipped(pool, database_url):
    locked = insert_command(database_url, "pause", age_seconds=5)
    free = insert_command(database_url, "stop")
    with psycopg.connect(database_url) as other_worker:
        other_worker.execute("SELECT id FROM producer_commands WHERE id = %s FOR UPDATE", (locked,))

        handled = CommandQueue(pool).process_next(lambda cmd: ("accepted", {}, None))

        assert handled.id == free


def test_stale_commands_expire_and_are_never_executed(pool, database_url):
    stale = insert_command(database_url, "start", age_seconds=61)
    queue = CommandQueue(pool, expiry_seconds=60)

    assert queue.expire_stale() == 1
    assert queue.process_next(lambda cmd: pytest.fail("a stale command was executed")) is None
    assert command_row(database_url, stale)[0] == "expired"


def test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(pool, database_url):
    broken = insert_command(database_url, "start", age_seconds=5)
    later = insert_command(database_url, "stop")
    queue = CommandQueue(pool)

    def explode(cmd):
        raise RuntimeError("bug")

    queue.process_next(explode)
    assert command_row(database_url, broken)[:3] == ("failed", None, "RuntimeError: bug")
    assert queue.process_next(lambda cmd: ("accepted", {}, None)).id == later


def test_heartbeat_creates_then_updates_the_producer_status(pool, database_url):
    queue = CommandQueue(pool)
    queue.heartbeat("producer-local", mode="worker", state="idle", active_replay_id=None, version="test")
    replay_id = uuid.uuid4()
    queue.heartbeat("producer-local", mode="worker", state="RUNNING", active_replay_id=replay_id, version="test")

    with psycopg.connect(database_url) as conn:
        rows = conn.execute("SELECT state, active_replay_id, last_heartbeat > now() - interval '5 seconds' "
                            "FROM producer_status").fetchall()
    assert rows == [("RUNNING", replay_id, True)]
