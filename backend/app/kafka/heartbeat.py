"""consumer_status heartbeat (spec §6.4): read by /health and the replay status page."""

from __future__ import annotations

from datetime import datetime

from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool


class ConsumerStatusStore:
    def __init__(self, pool: ConnectionPool) -> None:
        self.pool = pool

    def write(self, consumer_id: str, *, last_poll: datetime | None, last_commit: datetime | None,
              broker_connected: bool, processed_total: int, failed_total: int, partition_lag: dict[str, int]) -> None:
        with self.pool.connection() as conn:
            conn.execute(
                "INSERT INTO consumer_status (consumer_id, last_poll, last_commit, broker_connected, processed_total, "
                "failed_total, partition_lag, updated_at) VALUES (%s, %s, %s, %s, %s, %s, %s, now()) "
                "ON CONFLICT (consumer_id) DO UPDATE SET last_poll = EXCLUDED.last_poll, "
                "last_commit = EXCLUDED.last_commit, broker_connected = EXCLUDED.broker_connected, "
                "processed_total = EXCLUDED.processed_total, failed_total = EXCLUDED.failed_total, "
                "partition_lag = EXCLUDED.partition_lag, updated_at = now()",
                (consumer_id, last_poll, last_commit, broker_connected, processed_total, failed_total, Jsonb(partition_lag)))
