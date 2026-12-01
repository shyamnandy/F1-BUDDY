"""One batch of Kafka messages -> one database transaction (spec §6.4).

1. Validate each message against the envelope; invalid ones become dead letters.
2. In one transaction: parent stubs, idempotent writes per table, replay_progress.
3. A data or constraint error on some row: split the batch in halves until the bad row is
   isolated (it becomes a dead letter) and persist the rest.
Transient database errors (connection lost, serialization failure) propagate: the caller retries
the whole batch and never commits offsets for it.
"""

from __future__ import annotations

import json
import logging
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

import psycopg
from psycopg_pool import ConnectionPool
from pydantic import ValidationError

from app.repositories import ingest
from app.schemas.events import Event, validate_event

log = logging.getLogger(__name__)

# Errors caused by a row's data: isolate the row. Anything else from the database is not the row's fault.
ROW_ERRORS = (psycopg.DataError, psycopg.IntegrityError)
TRANSIENT_ERRORS = (psycopg.OperationalError, psycopg.InterfaceError)  # includes serialization failures, PoolTimeout
PLACEHOLDER = 104


@dataclass(frozen=True)
class Message:
    topic: str
    partition: int
    offset: int
    key: bytes | None
    value: bytes | None


@dataclass(frozen=True)
class DeadLetter:
    message: Message
    error_type: str
    error: str


@dataclass
class BatchResult:
    processed: int = 0
    inserted: int = 0
    duplicates: int = 0
    dead_letters: list[DeadLetter] = field(default_factory=list)


class BatchProcessor:
    def __init__(self, pool: ConnectionPool) -> None:
        self.pool = pool

    def process(self, messages: list[Message]) -> BatchResult:
        result = BatchResult()
        valid: list[tuple[Message, Event]] = []
        for message in messages:
            try:
                valid.append((message, validate_event(json.loads(message.value))))
            except (ValueError, TypeError, ValidationError) as exc:  # bad JSON, null value, schema mismatch
                result.dead_letters.append(DeadLetter(message, type(exc).__name__, str(exc)[:500]))
        self._persist_isolating_bad_rows(valid, result)
        return result

    def _persist_isolating_bad_rows(self, items: list[tuple[Message, Event]], result: BatchResult) -> None:
        if not items:
            return
        try:
            processed, inserted = self._persist(items)
        except ROW_ERRORS as exc:
            if len(items) == 1:
                log.warning("dead letter at %s[%d]@%d: %s", items[0][0].topic, items[0][0].partition,
                            items[0][0].offset, exc)
                result.dead_letters.append(DeadLetter(items[0][0], type(exc).__name__, str(exc)[:500]))
                return
            middle = len(items) // 2
            self._persist_isolating_bad_rows(items[:middle], result)
            self._persist_isolating_bad_rows(items[middle:], result)
            return
        result.processed += processed
        result.inserted += inserted
        result.duplicates += processed - inserted

    def _persist(self, items: list[tuple[Message, Event]]) -> tuple[int, int]:
        """Write `items` in one transaction; return (processed, inserted)."""
        # Rows per type with unique keys (the later message wins), keeping each message's key.
        rows: dict[str, dict[tuple[Any, ...], tuple[Any, ...]]] = defaultdict(dict)
        keyed: list[tuple[Message, Event, tuple[Any, ...]]] = []
        for message, event in items:
            row = ingest.row_for(event)
            key = ingest.identity(event.event_type, row)
            rows[event.event_type][key] = row
            keyed.append((message, event, key))

        session_keys = {event.session_key for _, event in items}
        driver_pairs = {(e.session_key, e.driver_number) for _, e in items
                        if e.event_type in ingest.DRIVER_CHILD_TYPES and e.driver_number is not None}
        inserted_keys: dict[str, set[tuple[Any, ...]]] = {}
        with self.pool.connection() as conn, conn.transaction():
            # Full session and driver rows first, so their own arrival counts as an insert, then stubs.
            inserted_keys["session"] = ingest.write(conn, "session", list(rows["session"].values()))
            ingest.ensure_sessions(conn, session_keys)
            inserted_keys["driver"] = ingest.write(conn, "driver", list(rows["driver"].values()))
            ingest.ensure_drivers(conn, driver_pairs)
            for event_type in ("car_data", "lap", "stint", "pit", "race_control", "weather", "session_result"):
                inserted_keys[event_type] = ingest.write(conn, event_type, list(rows[event_type].values()))

            groups: dict[tuple[Any, str, int], dict[str, Any]] = defaultdict(
                lambda: {"processed": 0, "inserted": 0, "duplicates": 0, "placeholders": 0, "latest": None})
            credited: set[tuple[str, tuple[Any, ...]]] = set()
            for message, event, key in keyed:
                group = groups[(event.replay_id, message.topic, message.partition)]
                group["processed"] += 1
                if key in inserted_keys[event.event_type] and (event.event_type, key) not in credited:
                    credited.add((event.event_type, key))
                    group["inserted"] += 1
                else:
                    group["duplicates"] += 1
                if event.event_type == "car_data" and _has_placeholder(event):
                    group["placeholders"] += 1
                if event.source_timestamp:
                    when = datetime.fromisoformat(event.source_timestamp).astimezone(timezone.utc)
                    group["latest"] = when if group["latest"] is None else max(group["latest"], when)
            ingest.add_progress(conn, groups)
        return len(keyed), len(credited)


def _has_placeholder(event: Event) -> bool:
    payload = event.payload
    return PLACEHOLDER in (payload.brake, payload.throttle) or (payload.n_gear is not None and payload.n_gear > 8)
