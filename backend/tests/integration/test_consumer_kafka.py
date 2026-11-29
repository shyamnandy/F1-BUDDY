"""The consumer against a real broker and database: exactly-once rows, crash recovery, DLQ (spec §6.4–6.5, §17)."""

import json
import time
import uuid

import psycopg
import pytest
from confluent_kafka import Consumer, Producer

from app.kafka.consumer_worker import ConsumerWorker, consumer_config
from app.kafka.dlq import DeadLetterPublisher
from app.kafka.heartbeat import ConsumerStatusStore
from app.kafka.message_handler import BatchProcessor
from events_factory import car_events, reference_events

pytestmark = pytest.mark.integration


def publish(bootstrap, topic, events, key):
    producer = Producer({"bootstrap.servers": bootstrap})
    for e in events:
        producer.produce(topic, key=key(e), value=json.dumps(e).encode() if isinstance(e, dict) else e)
    assert producer.flush(30) == 0


def make_worker(pool, bootstrap, topics, group, consumer=None):
    consumer = consumer or Consumer(consumer_config({"bootstrap.servers": bootstrap}, group))
    return ConsumerWorker(consumer, BatchProcessor(pool),
                          DeadLetterPublisher(Producer({"bootstrap.servers": bootstrap}), topics["dlq"]),
                          ConsumerStatusStore(pool), consumer_id=f"test-{group}",
                          topics=[topics["telemetry"], topics["reference"]], batch_timeout=0.5, heartbeat_seconds=0)


def drain(worker, expected, seconds=60):
    """Run steps until `expected` messages were handled (or time runs out)."""
    worker.consumer.subscribe(worker.topics, on_assign=worker._on_assign, on_revoke=worker._on_revoke)
    handled, deadline = 0, time.monotonic() + seconds
    while handled < expected and time.monotonic() < deadline:
        handled += worker.step()
    return handled


def count(url, table):
    with psycopg.connect(url) as conn:
        return conn.execute(f"SELECT count(*) FROM {table}").fetchone()[0]


def committed(bootstrap, group, topic):
    from confluent_kafka import TopicPartition

    probe = Consumer({"bootstrap.servers": bootstrap, "group.id": group})
    offsets = probe.committed([TopicPartition(topic, 0), TopicPartition(topic, 1)], timeout=10)
    probe.close()
    return sum(max(tp.offset, 0) for tp in offsets)


def test_published_events_are_stored_once_and_offsets_committed(pool, migrated_database, kafka_bootstrap, kafka_topics):
    cars, refs = car_events(driver=3, count=300), reference_events()[:200]
    publish(kafka_bootstrap, kafka_topics["telemetry"], cars, key=lambda e: f"11377:{e['driver_number']}".encode())
    publish(kafka_bootstrap, kafka_topics["reference"], refs, key=lambda e: b"11377")
    group = f"g-{uuid.uuid4().hex[:8]}"

    worker = make_worker(pool, kafka_bootstrap, kafka_topics, group)
    assert drain(worker, 500) == 500
    worker.consumer.close()

    assert count(migrated_database, "telemetry") == 300
    assert committed(kafka_bootstrap, group, kafka_topics["telemetry"]) == 300
    assert committed(kafka_bootstrap, group, kafka_topics["reference"]) == 200
    # A new instance in the same group finds nothing left to do.
    again = make_worker(pool, kafka_bootstrap, kafka_topics, group)
    assert drain(again, 1, seconds=8) == 0
    again.consumer.close()


class CrashBeforeOffsetCommit:
    """A real consumer whose offset commit never happens: the process 'dies' after the DB commit."""

    def __init__(self, consumer):
        self._consumer = consumer

    def __getattr__(self, name):
        return getattr(self._consumer, name)

    def commit(self, *args, **kwargs):
        raise RuntimeError("process killed before the offset commit")


def test_a_crash_between_db_commit_and_offset_commit_reprocesses_without_duplicates(
        pool, migrated_database, kafka_bootstrap, kafka_topics):
    cars = car_events(driver=63, count=250)
    publish(kafka_bootstrap, kafka_topics["telemetry"], cars, key=lambda e: b"11377:63")
    group = f"g-{uuid.uuid4().hex[:8]}"

    real = Consumer(consumer_config({"bootstrap.servers": kafka_bootstrap}, group))
    crashing = make_worker(pool, kafka_bootstrap, kafka_topics, group, consumer=CrashBeforeOffsetCommit(real))
    drain(crashing, 250)
    real.close()
    assert count(migrated_database, "telemetry") == 250
    assert committed(kafka_bootstrap, group, kafka_topics["telemetry"]) == 0

    restarted = make_worker(pool, kafka_bootstrap, kafka_topics, group)
    assert drain(restarted, 250) == 250  # redelivered
    restarted.consumer.close()

    assert count(migrated_database, "telemetry") == 250
    with psycopg.connect(migrated_database) as conn:
        assert conn.execute("SELECT sum(processed), sum(inserted), sum(duplicates) FROM replay_progress").fetchone() == (
            500, 250, 250)


def test_a_malformed_message_goes_to_the_dlq_with_its_error_headers(pool, migrated_database, kafka_bootstrap, kafka_topics):
    publish(kafka_bootstrap, kafka_topics["telemetry"], [b'{"not": "an event"}'], key=lambda e: b"11377:3")
    worker = make_worker(pool, kafka_bootstrap, kafka_topics, f"g-{uuid.uuid4().hex[:8]}")
    drain(worker, 1)
    worker.consumer.close()

    reader = Consumer({"bootstrap.servers": kafka_bootstrap, "group.id": f"r-{uuid.uuid4().hex[:8]}",
                       "auto.offset.reset": "earliest"})
    reader.subscribe([kafka_topics["dlq"]])
    message, deadline = None, time.monotonic() + 30
    while message is None and time.monotonic() < deadline:
        candidate = reader.poll(1.0)
        if candidate is not None and candidate.error() is None:
            message = candidate
    reader.close()

    headers = {k: v.decode() for k, v in message.headers()}
    assert message.value() == b'{"not": "an event"}'
    assert headers["error_type"] == "ValidationError"
    assert headers["source_topic"] == kafka_topics["telemetry"]
    assert {"error_message", "failed_at", "source_partition", "source_offset"} <= set(headers)
    with psycopg.connect(migrated_database) as conn:
        assert conn.execute("SELECT failed_total FROM consumer_status").fetchone() == (1,)
