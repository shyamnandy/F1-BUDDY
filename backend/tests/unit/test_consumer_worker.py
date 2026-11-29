"""Consumer loop ordering rules (spec §6.4), with a fake Kafka consumer and a fake processor.

Offsets move only after the database commit (and after dead letters are confirmed); transient
database errors are retried a bounded number of times; persistent failure stops the worker.
"""

import psycopg
import pytest

from app.kafka.consumer_worker import ConsumerWorker, DatabaseUnavailable
from app.kafka.dlq import DeliveryFailed
from app.kafka.message_handler import BatchResult, DeadLetter, Message


class FakeKafkaMessage:
    def __init__(self, topic, partition, offset, value=b"{}"):
        self._t, self._p, self._o, self._v = topic, partition, offset, value

    def error(self): return None
    def topic(self): return self._t
    def partition(self): return self._p
    def offset(self): return self._o
    def key(self): return b"k"
    def value(self): return self._v


class FakeConsumer:
    def __init__(self, batches, log, fail_commits=0):
        self.batches = list(batches)
        self.log = log
        self.fail_commits = fail_commits
        self.committed = []

    def subscribe(self, topics, on_assign=None, on_revoke=None): self.on_revoke = on_revoke
    def consume(self, num_messages=500, timeout=1.0): return self.batches.pop(0) if self.batches else []
    def assignment(self): return []
    def close(self): pass

    def commit(self, offsets=None, asynchronous=True):
        if self.fail_commits:
            self.fail_commits -= 1
            raise RuntimeError("commit failed")
        self.log.append("commit")
        self.committed.append(sorted((tp.topic, tp.partition, tp.offset) for tp in offsets))


class FakeProcessor:
    def __init__(self, log, failures=0, dead=False):
        self.log, self.failures, self.dead = log, failures, dead
        self.calls = 0

    def process(self, batch):
        self.calls += 1
        if self.calls <= self.failures:
            raise psycopg.OperationalError("connection lost")
        self.log.append("db commit")
        dead = [DeadLetter(batch[0], "ValidationError", "bad")] if self.dead else []
        return BatchResult(processed=len(batch) - len(dead), inserted=len(batch) - len(dead), dead_letters=dead)


class FakeDeadLetters:
    def __init__(self, log, fail=False):
        self.log, self.fail = log, fail

    def send(self, dead): self.log.append("dlq send")

    def flush(self, timeout=130.0):
        if self.fail:
            raise DeliveryFailed("1 failed")
        self.log.append("dlq confirmed")


class FakeStatus:
    def __init__(self): self.writes = []
    def write(self, consumer_id, **fields): self.writes.append(fields)


def make(batches, *, failures=0, dead=False, dlq_fails=False, fail_commits=0):
    log, sleeps = [], []
    consumer = FakeConsumer(batches, log, fail_commits)
    worker = ConsumerWorker(consumer, FakeProcessor(log, failures, dead), FakeDeadLetters(log, dlq_fails), FakeStatus(),
                            consumer_id="c1", topics=["t"], sleep=sleeps.append)
    worker.consumer.subscribe(["t"], on_revoke=worker._on_revoke)
    return worker, consumer, log, sleeps


BATCH = [FakeKafkaMessage("t", 0, 5), FakeKafkaMessage("t", 0, 6), FakeKafkaMessage("t", 1, 40)]


def test_offsets_are_committed_after_the_database_one_past_the_highest_per_partition():
    worker, consumer, log, _ = make([BATCH])

    worker.step()

    assert log == ["db commit", "commit"]
    assert consumer.committed == [[("t", 0, 7), ("t", 1, 41)]]


def test_transient_database_errors_are_retried_with_backoff_before_committing():
    worker, consumer, log, sleeps = make([BATCH], failures=2)

    worker.step()

    assert sleeps == [2, 4]
    assert log == ["db commit", "commit"]


def test_a_database_that_stays_down_stops_the_worker_without_committing():
    worker, consumer, log, sleeps = make([BATCH], failures=99)

    with pytest.raises(DatabaseUnavailable):
        worker.step()

    assert consumer.committed == []
    assert sleeps == [2, 4, 8, 16]  # 5 attempts, waits capped at 30 s


def test_run_exits_non_zero_when_the_database_stays_down():
    worker, _, _, _ = make([BATCH], failures=99)
    assert worker.run() == 1


def test_dead_letters_are_confirmed_before_offsets_move():
    worker, _, log, _ = make([BATCH], dead=True)

    worker.step()

    assert log == ["db commit", "dlq send", "dlq confirmed", "commit"]


def test_an_unconfirmed_dead_letter_keeps_the_offsets_where_they_were():
    worker, consumer, _, _ = make([BATCH], dead=True, dlq_fails=True)

    with pytest.raises(DeliveryFailed):
        worker.step()
    assert consumer.committed == []


def test_offsets_whose_commit_failed_are_committed_when_partitions_are_revoked():
    worker, consumer, _, _ = make([BATCH], fail_commits=1)

    worker.step()  # database committed, offset commit failed: offsets stay pending
    assert consumer.committed == []

    consumer.on_revoke(consumer, [])
    assert consumer.committed == [[("t", 0, 7), ("t", 1, 41)]]


def test_offsets_of_revoked_partitions_are_dropped_if_their_commit_still_fails():
    from confluent_kafka import TopicPartition

    worker, consumer, _, _ = make([BATCH], fail_commits=2)
    worker.step()  # commit fails: pending
    consumer.on_revoke(consumer, [TopicPartition("t", 0)])  # commit fails again during the rebalance

    # Partition 0 now belongs to someone else (it will be redelivered there; rows are deduplicated).
    # Only partition 1's offset is still ours to commit.
    worker._commit_pending()
    assert consumer.committed == [[("t", 1, 41)]]


def test_heartbeat_reports_totals():
    worker, _, _, _ = make([BATCH], dead=True)
    worker.step()

    beat = worker.status.writes[-1]
    assert (beat["processed_total"], beat["failed_total"]) == (2, 1)
    assert beat["last_poll"] is not None and beat["last_commit"] is not None
