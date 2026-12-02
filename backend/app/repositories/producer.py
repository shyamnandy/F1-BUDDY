"""The producer's control plane tables: producer_status (heartbeat) and producer_commands (the queue)."""

from __future__ import annotations

from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb


def producer_alive(conn: psycopg.Connection, offline_after_s: int = 30) -> bool:
    """True when the newest heartbeat is younger than the limit."""
    row = conn.execute("SELECT max(last_heartbeat) > now() - make_interval(secs => %s) FROM producer_status",
                       (offline_after_s,)).fetchone()
    return bool(row[0])


def insert_command(conn: psycopg.Connection, command: str, args: dict[str, Any]) -> int:
    row = conn.execute("INSERT INTO producer_commands (command, args) VALUES (%s, %s) RETURNING id",
                       (command, Jsonb(args))).fetchone()
    return row[0]


def get_command(conn: psycopg.Connection, command_id: int) -> dict[str, Any] | None:
    with conn.cursor(row_factory=dict_row) as cur:
        return cur.execute("SELECT id AS command_id, command, args, status, result, error, created_at, finished_at "
                           "FROM producer_commands WHERE id = %s", (command_id,)).fetchone()
