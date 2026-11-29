"""Producer settings from environment variables (spec §14). Secrets never appear in logs."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import Any, Mapping


@dataclass(frozen=True)
class Settings:
    database_url: str
    kafka_bootstrap_servers: str
    openf1_base_url: str = "https://api.openf1.org/v1/"
    kafka_security_protocol: str = "PLAINTEXT"
    kafka_sasl_mechanism: str | None = None
    kafka_sasl_username: str | None = None
    kafka_sasl_password: str | None = field(default=None, repr=False)
    kafka_ssl_ca_pem: str | None = field(default=None, repr=False)
    topic_telemetry: str = "f1.telemetry.raw"
    topic_reference: str = "f1.session.reference"
    producer_id: str = "producer-local"
    fetch_window_seconds: int = 300
    max_publish_msgs_per_s: int = 250

    @classmethod
    def from_env(cls, env: Mapping[str, str] = os.environ) -> Settings:
        def get(name: str) -> str | None:
            value = env.get(name, "").strip()
            return value or None

        missing = [name for name in ("DATABASE_URL", "KAFKA_BOOTSTRAP_SERVERS") if not get(name)]
        if missing:
            raise SystemExit(f"Missing required environment variables: {', '.join(missing)}")
        return cls(
            database_url=get("DATABASE_URL"),
            kafka_bootstrap_servers=get("KAFKA_BOOTSTRAP_SERVERS"),
            openf1_base_url=get("OPENF1_BASE_URL") or cls.openf1_base_url,
            kafka_security_protocol=get("KAFKA_SECURITY_PROTOCOL") or cls.kafka_security_protocol,
            kafka_sasl_mechanism=get("KAFKA_SASL_MECHANISM"),
            kafka_sasl_username=get("KAFKA_SASL_USERNAME"),
            kafka_sasl_password=get("KAFKA_SASL_PASSWORD"),
            kafka_ssl_ca_pem=get("KAFKA_SSL_CA_PEM"),
            topic_telemetry=get("KAFKA_TOPIC_TELEMETRY") or cls.topic_telemetry,
            topic_reference=get("KAFKA_TOPIC_REFERENCE") or cls.topic_reference,
            producer_id=get("PRODUCER_ID") or cls.producer_id,
            fetch_window_seconds=int(get("FETCH_WINDOW_SECONDS") or cls.fetch_window_seconds),
            max_publish_msgs_per_s=int(get("MAX_PUBLISH_MSGS_PER_S") or cls.max_publish_msgs_per_s),
        )

    def kafka_connection(self) -> dict[str, Any]:
        return {"bootstrap_servers": self.kafka_bootstrap_servers, "security_protocol": self.kafka_security_protocol,
                "sasl_mechanism": self.kafka_sasl_mechanism, "sasl_username": self.kafka_sasl_username,
                "sasl_password": self.kafka_sasl_password, "ssl_ca_pem": self.kafka_ssl_ca_pem}
