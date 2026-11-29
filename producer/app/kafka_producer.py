"""Kafka publishing (spec §6.3). Asynchronous produce; flush() is the point where delivery is confirmed."""

from __future__ import annotations

import logging
from typing import Any

log = logging.getLogger(__name__)


class DeliveryFailed(Exception):
    """At least one message wasn't confirmed by the broker. The checkpoint must not move."""


def connection_config(*, bootstrap_servers: str, security_protocol: str = "PLAINTEXT", sasl_mechanism: str | None = None,
                      sasl_username: str | None = None, sasl_password: str | None = None,
                      ssl_ca_pem: str | None = None) -> dict[str, Any]:
    """Broker address and security settings shared by producer, consumer and admin clients."""
    config: dict[str, Any] = {"bootstrap.servers": bootstrap_servers, "security.protocol": security_protocol}
    if security_protocol.startswith("SASL"):
        config.update({"sasl.mechanism": sasl_mechanism, "sasl.username": sasl_username, "sasl.password": sasl_password})
    if ssl_ca_pem:
        config["ssl.ca.pem"] = ssl_ca_pem  # the CA certificate's contents, from KAFKA_SSL_CA_PEM
    return config


def client_config(**connection: Any) -> dict[str, Any]:
    """Producer settings: durable, idempotent, compressed, and with librdkafka's queue capped for 512 MB hosts."""
    return {
        **connection_config(**connection),
        "acks": "all",
        "enable.idempotence": True,
        "compression.type": "zstd",
        "linger.ms": 50,
        "delivery.timeout.ms": 120_000,
        "queue.buffering.max.messages": 10_000,  # librdkafka's default allows about 100,000
    }


def missing_topics(config: dict[str, Any], topics: list[str], timeout: float = 10.0) -> list[str]:
    from confluent_kafka.admin import AdminClient

    existing = AdminClient(config).list_topics(timeout=timeout).topics
    return [topic for topic in topics if topic not in existing]


class KafkaPublisher:
    def __init__(self, config: dict[str, Any] | None = None, producer: Any = None) -> None:
        if producer is None:
            from confluent_kafka import Producer

            producer = Producer({**(config or {}), "throttle_cb": _log_throttle, "error_cb": _log_error})
        self._producer = producer
        self._failed = 0
        self._first_error: str | None = None

    def _on_delivery(self, error: Any, message: Any) -> None:
        if error is not None:
            self._failed += 1
            self._first_error = self._first_error or str(error)

    def publish(self, topic: str, key: str, value: bytes) -> None:
        """Queue one message. Never waits for the broker (that would cap throughput at a few msgs/s)."""
        while True:
            try:
                self._producer.produce(topic, key=key, value=value, on_delivery=self._on_delivery)
                break
            except BufferError:  # local queue full: let deliveries drain, then retry
                self._producer.poll(0.5)
        self._producer.poll(0)

    def flush(self, timeout: float = 130.0) -> None:
        """Wait for every queued message; raise DeliveryFailed unless all were confirmed.

        The default outlasts delivery.timeout.ms (120 s), so the answer is final: librdkafka has
        either delivered or given up on every message, never "still retrying"."""
        unconfirmed = self._producer.flush(timeout)
        failed, first_error = self._failed, self._first_error
        self._failed, self._first_error = 0, None
        if failed or unconfirmed:
            raise DeliveryFailed(f"{failed} failed, {unconfirmed} unconfirmed: {first_error or 'flush timed out'}")


def _log_throttle(event: Any) -> None:
    log.warning("Kafka broker throttling: %s; consider lowering MAX_PUBLISH_MSGS_PER_S", event)


def _log_error(error: Any) -> None:
    log.error("Kafka client error: %s", error)
