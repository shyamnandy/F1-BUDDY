"""Test doubles built on the real recorded OpenF1 data (fixtures/openf1/11377)."""

import json
from datetime import datetime, timezone
from pathlib import Path

from app.fetcher import REFERENCE_ENDPOINTS

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures" / "openf1" / "11377"
UTC = timezone.utc
# The recorded car_data covers VER (3) and RUS (63) from 11:52:25.352 to 12:03:17.938 UTC.
SINCE = datetime(2026, 9, 26, 11, 52, 25, 352000, tzinfo=UTC)
UNTIL = datetime(2026, 9, 26, 12, 2, 25, 352000, tzinfo=UTC)  # 10 minutes = two 300 s windows


def load(name):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def car_rows(driver, since=SINCE, until=UNTIL):
    return [row for row in load(f"car_data_{driver}.json")
            if since <= datetime.fromisoformat(row["date"]) < until]


class FixtureFetcher:
    """Answers like Fetcher, from the recorded responses."""

    def __init__(self):
        self.car_windows = []

    def reference(self, session_key):
        return {endpoint: load(f"{endpoint}.json") for endpoint in REFERENCE_ENDPOINTS}

    def car_window(self, session_key, drivers, start, end):
        self.car_windows.append((start, end))
        rows = [row for driver in drivers for row in car_rows(driver, start, end)]
        return sorted(rows, key=lambda row: datetime.fromisoformat(row["date"]))


REFERENCE_RECORDS = sum(len(load(f"{endpoint}.json")) for endpoint in REFERENCE_ENDPOINTS)


class RecordingPublisher:
    """Stands in for KafkaPublisher: keeps messages; can fail a given flush or run a hook per publish."""

    def __init__(self, fail_flush=None, on_publish=None, clock=None):
        self.messages = []
        self.flushes = 0
        self.fail_flush = fail_flush
        self.on_publish = on_publish
        self.clock = clock
        self.publish_times = []

    def publish(self, topic, key, value):
        self.messages.append((topic, key, json.loads(value)))
        if self.clock:
            self.publish_times.append(self.clock())
        if self.on_publish:
            self.on_publish(self)

    def flush(self, timeout=30.0):
        from app.kafka_producer import DeliveryFailed

        self.flushes += 1
        if self.flushes == self.fail_flush:
            raise DeliveryFailed("1 failed, 0 unconfirmed: Broker: Not enough in-sync replicas")

    def on(self, topic):
        return [message for message in self.messages if message[0] == topic]
