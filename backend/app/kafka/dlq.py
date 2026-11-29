"""Dead-letter queue (spec §6.4): the original message plus headers saying what went wrong and where it came from."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Callable

from app.kafka.message_handler import DeadLetter


class DeliveryFailed(Exception):
    """A dead letter wasn't confirmed by the broker; offsets must not move past it."""


class DeadLetterPublisher:
    def __init__(self, producer: Any, topic: str, now: Callable[[], datetime] = lambda: datetime.now(timezone.utc)) -> None:
        self.producer, self.topic, self.now = producer, topic, now
        self._failed = 0
        self._first_error: str | None = None

    def _on_delivery(self, error: Any, message: Any) -> None:
        if error is not None:
            self._failed += 1
            self._first_error = self._first_error or str(error)

    def send(self, dead: DeadLetter) -> None:
        source = dead.message
        headers = [
            ("error_type", dead.error_type),
            ("error_message", dead.error[:1000]),
            ("failed_at", self.now().isoformat(timespec="milliseconds")),
            ("source_topic", source.topic),
            ("source_partition", str(source.partition)),
            ("source_offset", str(source.offset)),
        ]
        self.producer.produce(self.topic, key=source.key, value=source.value if source.value is not None else b"",
                              headers=headers, on_delivery=self._on_delivery)
        self.producer.poll(0)

    def flush(self, timeout: float = 130.0) -> None:
        unconfirmed = self.producer.flush(timeout)
        failed, first_error = self._failed, self._first_error
        self._failed, self._first_error = 0, None
        if failed or unconfirmed:
            raise DeliveryFailed(f"{failed} dead letters failed, {unconfirmed} unconfirmed: {first_error or 'timeout'}")
