"""Kafka consumer worker (spec §6.4).

    python -m app.kafka.consumer_worker

Loop: consume up to 500 messages or 1 s -> one database transaction -> dead letters confirmed ->
offsets committed synchronously. Delivery is at-least-once; persistence is idempotent, so
redelivery never creates duplicate rows. Never described as exactly-once.
"""

from __future__ import annotations

import logging
import signal
import sys
import time
from datetime import datetime, timezone
from typing import Any, Callable

from confluent_kafka import KafkaError, TopicPartition

from app.kafka.message_handler import TRANSIENT_ERRORS, BatchResult, Message

log = logging.getLogger(__name__)


class DatabaseUnavailable(Exception):
    """The database kept failing for one batch; exit so the process restarts and the batch is redelivered."""


def consumer_config(connection: dict[str, Any], group_id: str) -> dict[str, Any]:
    return {
        **connection,
        "group.id": group_id,
        "enable.auto.commit": False,  # offsets are committed only after the database commit
        "auto.offset.reset": "earliest",
        "queued.max.messages.kbytes": 8192,  # cap prefetch memory (librdkafka's defaults allow tens of MB)
        "fetch.max.bytes": 1048576,
    }


class ConsumerWorker:
    def __init__(self, consumer: Any, processor: Any, dead_letters: Any, status: Any, *, consumer_id: str,
                 topics: list[str], batch_size: int = 500, batch_timeout: float = 1.0, max_db_attempts: int = 5,
                 heartbeat_seconds: float = 10.0, clock: Callable[[], float] = time.monotonic,
                 sleep: Callable[[float], None] = time.sleep,
                 now: Callable[[], datetime] = lambda: datetime.now(timezone.utc)) -> None:
        self.consumer, self.processor, self.dead_letters, self.status = consumer, processor, dead_letters, status
        self.consumer_id, self.topics = consumer_id, topics
        self.batch_size, self.batch_timeout, self.max_db_attempts = batch_size, batch_timeout, max_db_attempts
        self.heartbeat_seconds, self.clock, self.sleep, self.now = heartbeat_seconds, clock, sleep, now
        self.processed_total = 0
        self.failed_total = 0
        self._pending: dict[tuple[str, int], int] = {}  # next offsets, persisted but not yet committed
        self._last_poll: datetime | None = None
        self._last_commit: datetime | None = None
        self._last_beat: float | None = None
        self._stopping = False

    def run(self) -> int:
        self.consumer.subscribe(self.topics, on_assign=self._on_assign, on_revoke=self._on_revoke)
        try:
            while not self._stopping:
                self.step()
            return 0
        except DatabaseUnavailable as exc:
            log.error("stopping: %s", exc)
            return 1
        except Exception:
            log.exception("consumer crashed")
            return 1
        finally:
            try:
                self.consumer.close()
            except Exception:
                log.exception("closing the consumer failed")

    def stop(self) -> None:
        self._stopping = True

    def step(self) -> int:
        """One poll and, if anything arrived, one batch. Returns the number of messages handled."""
        received = self.consumer.consume(num_messages=self.batch_size, timeout=self.batch_timeout)
        self._last_poll = self.now()
        batch = []
        for message in received:
            error = message.error()
            if error is not None:
                if error.code() != KafkaError._PARTITION_EOF:
                    log.warning("consume error: %s", error)
                continue
            batch.append(Message(message.topic(), message.partition(), message.offset(), message.key(), message.value()))
        if batch:
            result = self._process_with_retries(batch)
            for dead in result.dead_letters:
                self.dead_letters.send(dead)
            if result.dead_letters:
                self.dead_letters.flush()  # confirmed before the offsets move past them
            for message in batch:
                key = (message.topic, message.partition)
                self._pending[key] = max(self._pending.get(key, 0), message.offset + 1)
            self.processed_total += result.processed
            self.failed_total += len(result.dead_letters)
            self._commit_pending()
        self._heartbeat_if_due()
        return len(batch)

    def _process_with_retries(self, batch: list[Message]) -> BatchResult:
        for attempt in range(1, self.max_db_attempts + 1):
            try:
                return self.processor.process(batch)
            except TRANSIENT_ERRORS as exc:
                if attempt == self.max_db_attempts:
                    raise DatabaseUnavailable(f"database failed {attempt} times: {exc}") from exc
                delay = min(30, 2 ** attempt)
                log.warning("database error (%s); retry %d in %ss, offsets not committed", exc, attempt, delay)
                self.sleep(delay)
        raise AssertionError("unreachable")

    def _commit_pending(self) -> None:
        if not self._pending:
            return
        offsets = [TopicPartition(topic, partition, offset) for (topic, partition), offset in sorted(self._pending.items())]
        try:
            self.consumer.commit(offsets=offsets, asynchronous=False)
        except Exception as exc:  # rows are safe; redelivery after a crash is deduplicated
            log.warning("offset commit failed (%s); will retry", exc)
            return
        self._pending.clear()
        self._last_commit = self.now()

    def _on_assign(self, consumer: Any, partitions: list[Any]) -> None:
        log.info("assigned %s", [f"{p.topic}[{p.partition}]" for p in partitions])

    def _on_revoke(self, consumer: Any, partitions: list[Any]) -> None:
        log.info("revoked %s", [f"{p.topic}[{p.partition}]" for p in partitions])
        self._commit_pending()
        # If that commit failed, these partitions now belong to another consumer: their messages will be
        # redelivered there (and deduplicated), and committing for them later would only fail again.
        for partition in partitions:
            self._pending.pop((partition.topic, partition.partition), None)

    def _heartbeat_if_due(self) -> None:
        if self._last_beat is not None and self.clock() - self._last_beat < self.heartbeat_seconds:
            return
        self._last_beat = self.clock()
        try:
            self.status.write(self.consumer_id, last_poll=self._last_poll, last_commit=self._last_commit,
                              broker_connected=self._broker_connected(), processed_total=self.processed_total,
                              failed_total=self.failed_total, partition_lag=self._lag())
        except Exception:  # a missed heartbeat must not stop consumption
            log.exception("heartbeat failed")

    def _broker_connected(self) -> bool:
        try:
            self.consumer.list_topics(timeout=2)
            return True
        except Exception:
            return False

    def _lag(self) -> dict[str, int]:
        lag: dict[str, int] = {}
        try:
            assigned = self.consumer.assignment()
            for tp in self.consumer.position(assigned) if assigned else []:
                _, high = self.consumer.get_watermark_offsets(tp, cached=True)
                if high >= 0 and tp.offset >= 0:
                    lag[f"{tp.topic}[{tp.partition}]"] = high - tp.offset
        except Exception:
            log.debug("lag unavailable", exc_info=True)
        return lag


def main() -> int:
    from confluent_kafka import Consumer, Producer
    from confluent_kafka.admin import AdminClient
    from psycopg_pool import ConnectionPool

    from app.kafka.config import ConsumerSettings
    from app.kafka.dlq import DeadLetterPublisher
    from app.kafka.heartbeat import ConsumerStatusStore
    from app.kafka.message_handler import BatchProcessor
    from app.utils.logging_config import configure_logging

    configure_logging()
    settings = ConsumerSettings.from_env()
    connection = settings.connection()
    topics = [settings.topic_telemetry, settings.topic_reference]
    existing = AdminClient(connection).list_topics(timeout=15).topics
    absent = [t for t in topics + [settings.topic_dlq] if t not in existing]
    if absent:
        log.error("Kafka topics missing: %s. Create them first (infrastructure/kafka/topics.md).", ", ".join(absent))
        return 2

    pool = ConnectionPool(settings.database_url, min_size=1, max_size=2, open=True,
                          kwargs={"application_name": f"f1-{settings.consumer_id}"})
    consumer = Consumer({**consumer_config(connection, settings.group_id),
                         "error_cb": lambda error: log.warning("kafka: %s", error)})
    dlq_producer = Producer({**connection, "acks": "all", "enable.idempotence": True, "linger.ms": 20,
                             "queue.buffering.max.messages": 1000})
    worker = ConsumerWorker(consumer, BatchProcessor(pool), DeadLetterPublisher(dlq_producer, settings.topic_dlq),
                            ConsumerStatusStore(pool), consumer_id=settings.consumer_id, topics=topics)
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: worker.stop())
    log.info("consumer %s ready (group %s, topics %s)", settings.consumer_id, settings.group_id, topics)
    code = worker.run()
    pool.close()
    return code


if __name__ == "__main__":
    sys.exit(main())
