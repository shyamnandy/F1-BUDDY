"""producer_runs and replay_checkpoints (spec §7.1–7.2). Control-plane tables only; telemetry goes through Kafka."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime

import psycopg
from psycopg.rows import class_row
from psycopg_pool import ConnectionPool

ACTIVE = ("STARTING", "RUNNING", "PAUSED", "STOPPING")
FINISHED = ("STOPPED", "COMPLETED", "FAILED", "INTERRUPTED")
RESUMABLE = ("STOPPED", "FAILED", "INTERRUPTED")


class ActiveRunExists(Exception):
    """The one_active_run index refused: another replay is active (here or on another machine)."""


@dataclass(frozen=True)
class Run:
    replay_id: uuid.UUID
    session_key: int
    status: str
    mode: str
    requested_speed: float | None
    effective_speed: float | None
    drivers: list[int] | None
    range_start: datetime | None
    range_end: datetime | None
    events_published: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


@dataclass(frozen=True)
class Checkpoint:
    replay_id: uuid.UUID
    phase: str
    window_end: datetime | None
    windows_completed: int
    events_published: int


RUN_COLUMNS = ("replay_id, session_key, status, mode, requested_speed, effective_speed, drivers, range_start, "
               "range_end, events_published, error, created_at, started_at, finished_at")


class RunRepository:
    def __init__(self, pool: ConnectionPool) -> None:
        self.pool = pool

    def create(self, *, replay_id: uuid.UUID, producer_id: str, session_key: int, mode: str, requested_speed: float,
               effective_speed: float, drivers: list[int] | None, range_start: datetime | None,
               range_end: datetime | None) -> None:
        with _one_active_run_guard(), self.pool.connection() as conn:
            conn.execute(
                "INSERT INTO producer_runs (replay_id, producer_id, session_key, status, mode, requested_speed, "
                "effective_speed, drivers, range_start, range_end) "
                "VALUES (%s, %s, %s, 'STARTING', %s, %s, %s, %s, %s, %s)",
                (replay_id, producer_id, session_key, mode, requested_speed, effective_speed, drivers,
                 range_start, range_end))

    def restart(self, replay_id: uuid.UUID) -> None:
        """Make a stopped, failed or interrupted run active again under the same replay_id."""
        with _one_active_run_guard(), self.pool.connection() as conn:
            conn.execute("UPDATE producer_runs SET status = 'STARTING', error = NULL, finished_at = NULL, "
                         "updated_at = now() WHERE replay_id = %s", (replay_id,))

    def set_status(self, replay_id: uuid.UUID, status: str, error: str | None = None) -> None:
        with self.pool.connection() as conn:
            conn.execute(
                "UPDATE producer_runs SET status = %(status)s, error = %(error)s, updated_at = now(), "
                " started_at = CASE WHEN %(status)s = 'RUNNING' AND started_at IS NULL THEN now() ELSE started_at END, "
                " finished_at = CASE WHEN %(status)s = ANY(%(finished)s) THEN now() ELSE NULL END "
                "WHERE replay_id = %(replay_id)s",
                {"status": status, "error": error, "finished": list(FINISHED), "replay_id": replay_id})

    def get(self, replay_id: uuid.UUID) -> Run | None:
        with self.pool.connection() as conn:
            return conn.cursor(row_factory=class_row(Run)).execute(
                f"SELECT {RUN_COLUMNS} FROM producer_runs WHERE replay_id = %s", (replay_id,)).fetchone()

    def latest_resumable(self) -> Run | None:
        with self.pool.connection() as conn:
            return conn.cursor(row_factory=class_row(Run)).execute(
                f"SELECT {RUN_COLUMNS} FROM producer_runs WHERE status = ANY(%s) ORDER BY created_at DESC LIMIT 1",
                (list(RESUMABLE),)).fetchone()

    def checkpoint(self, replay_id: uuid.UUID) -> Checkpoint | None:
        with self.pool.connection() as conn:
            return conn.cursor(row_factory=class_row(Checkpoint)).execute(
                "SELECT replay_id, phase, window_end, windows_completed, events_published "
                "FROM replay_checkpoints WHERE replay_id = %s", (replay_id,)).fetchone()

    def save_checkpoint(self, replay_id: uuid.UUID, *, phase: str, window_end: datetime | None,
                        windows_completed: int, events_published: int) -> None:
        with self.pool.connection() as conn, conn.transaction():
            conn.execute(
                "INSERT INTO replay_checkpoints (replay_id, phase, window_end, windows_completed, events_published) "
                "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (replay_id) DO UPDATE SET phase = EXCLUDED.phase, "
                "window_end = EXCLUDED.window_end, windows_completed = EXCLUDED.windows_completed, "
                "events_published = EXCLUDED.events_published, updated_at = now()",
                (replay_id, phase, window_end, windows_completed, events_published))
            conn.execute("UPDATE producer_runs SET events_published = %s, updated_at = now() WHERE replay_id = %s",
                         (events_published, replay_id))

    def mark_interrupted(self, producer_id: str) -> list[uuid.UUID]:
        """On startup: this producer's runs still marked active belong to a process of ours that died.
        Other producers' runs (e.g. a laptop backfill) are left alone."""
        with self.pool.connection() as conn:
            rows = conn.execute("UPDATE producer_runs SET status = 'INTERRUPTED', finished_at = now(), updated_at = now() "
                                "WHERE status = ANY(%s) AND producer_id = %s RETURNING replay_id",
                                (list(ACTIVE), producer_id)).fetchall()
        return [row[0] for row in rows]


class _one_active_run_guard:
    def __enter__(self) -> None:
        return None

    def __exit__(self, exc_type, exc, tb) -> bool:
        if isinstance(exc, psycopg.errors.UniqueViolation) and exc.diag.constraint_name == "one_active_run":
            raise ActiveRunExists("a replay is already active") from exc
        return False
