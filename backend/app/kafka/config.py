"""Kafka consumer settings from environment variables (spec §14). Secrets are never logged."""

from __future__ import annotations

import os
import socket
from dataclasses import dataclass, field
from typing import Any, Mapping


@dataclass(frozen=True)
class ConsumerSettings:
    database_url: str = field(repr=False)
    bootstrap_servers: str
    security_protocol: str = "PLAINTEXT"
    sasl_mechanism: str | None = None
    sasl_username: str | None = None
    sasl_password: str | None = field(default=None, repr=False)
    ssl_ca_pem: str | None = field(default=None, repr=False)
    topic_telemetry: str = "f1.telemetry.raw"
    topic_reference: str = "f1.session.reference"
    topic_dlq: str = "f1.dlq"
    group_id: str = "f1-telemetry-consumer"
    consumer_id: str = "consumer"

    @classmethod
    def from_env(cls, env: Mapping[str, str] = os.environ) -> ConsumerSettings:
        def get(name: str) -> str | None:
            return (env.get(name) or "").strip() or None

        missing = [name for name in ("DATABASE_URL", "KAFKA_BOOTSTRAP_SERVERS") if not get(name)]
        if missing:
            raise SystemExit(f"Missing required environment variables: {', '.join(missing)}")
        return cls(
            database_url=get("DATABASE_URL"),
            bootstrap_servers=get("KAFKA_BOOTSTRAP_SERVERS"),
            security_protocol=get("KAFKA_SECURITY_PROTOCOL") or cls.security_protocol,
            sasl_mechanism=get("KAFKA_SASL_MECHANISM"),
            sasl_username=get("KAFKA_SASL_USERNAME"),
            sasl_password=get("KAFKA_SASL_PASSWORD"),
            ssl_ca_pem=get("KAFKA_SSL_CA_PEM"),
            topic_telemetry=get("KAFKA_TOPIC_TELEMETRY") or cls.topic_telemetry,
            topic_reference=get("KAFKA_TOPIC_REFERENCE") or cls.topic_reference,
            topic_dlq=get("KAFKA_TOPIC_DLQ") or cls.topic_dlq,
            group_id=get("KAFKA_CONSUMER_GROUP") or cls.group_id,
            consumer_id=get("CONSUMER_ID") or f"consumer-{socket.gethostname()}",
        )

    def connection(self) -> dict[str, Any]:
        config: dict[str, Any] = {"bootstrap.servers": self.bootstrap_servers, "security.protocol": self.security_protocol}
        if self.security_protocol.startswith("SASL"):
            config.update({"sasl.mechanism": self.sasl_mechanism, "sasl.username": self.sasl_username,
                           "sasl.password": self.sasl_password})
        if self.ssl_ca_pem:
            config["ssl.ca.pem"] = self.ssl_ca_pem
        return config
