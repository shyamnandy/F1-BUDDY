"""producer_commands and the producer_status heartbeat (spec §7.3).

The API inserts commands; the worker claims the oldest pending one with FOR UPDATE SKIP LOCKED,
handles it, and records the result in the same transaction. Commands older than the expiry are
never executed, so a producer that was offline doesn't act on stale requests.
"""

from __future__ import annotations

import logging
import uuid
from dataclasses import dataclass
from typing import Any, Callable

from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

log = logging.getLogger(__name__)

# (status, result, error): ("accepted", {...}, None) or ("rejected", None, "reason")
CommandResult = tuple[str, dict[str, Any] | None, str | None]


@dataclass(frozen=True)
class Command:
    id: int
    command: str
    args: dict[str, Any]


class CommandQueue:
    def __init__(self, pool: ConnectionPool, expiry_seconds: int = 60) -> None:
        self.pool = pool
        self.expiry_seconds = expiry_seconds

    def expire_stale(self) -> int:
        with self.pool.connection() as conn:
            return conn.execute(
                "UPDATE producer_commands SET status = 'expired', finished_at = now() "
                "WHERE status = 'pending' AND created_at < now() - make_interval(secs => %s)",
                (self.expiry_seconds,)).rowcount

    def process_next(self, handler: Callable[[Command], CommandResult]) -> Command | None:
        with self.pool.connection() as conn, conn.transaction():
            row = conn.execute(
                "SELECT id, command, args FROM producer_commands "
                "WHERE status = 'pending' AND created_at >= now() - make_interval(secs => %s) "
                "ORDER BY created_at, id FOR UPDATE SKIP LOCKED LIMIT 1", (self.expiry_seconds,)).fetchone()
            if row is None:
                return None
            command = Command(*row)
            try:
                status, result, error = handler(command)
            except Exception as exc:  # a bug must not leave the command pending forever
                log.exception("command %s (%s) crashed", command.id, command.command)
                status, result, error = "failed", None, f"{type(exc).__name__}: {exc}"
            conn.execute(
                "UPDATE producer_commands SET status = %s, result = %s, error = %s, claimed_at = now(), "
                "finished_at = now() WHERE id = %s",
                (status, Jsonb(result) if result is not None else None, error, command.id))
            return command

    def heartbeat(self, producer_id: str, *, mode: str, state: str, active_replay_id: uuid.UUID | None,
                  version: str) -> None:
        with self.pool.connection() as conn:
            conn.execute(
                "INSERT INTO producer_status (producer_id, mode, state, active_replay_id, last_heartbeat, version) "
                "VALUES (%s, %s, %s, %s, now(), %s) ON CONFLICT (producer_id) DO UPDATE SET mode = EXCLUDED.mode, "
                "state = EXCLUDED.state, active_replay_id = EXCLUDED.active_replay_id, "
                "last_heartbeat = EXCLUDED.last_heartbeat, version = EXCLUDED.version",
                (producer_id, mode, state, active_replay_id, version))
