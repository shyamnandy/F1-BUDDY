"""Shared fixtures. Integration fixtures fail (never skip) when their service isn't configured."""

import os
import uuid
from pathlib import Path

import psycopg
import pytest
from psycopg import sql
from psycopg.conninfo import make_conninfo
from psycopg_pool import ConnectionPool

REPO = Path(__file__).resolve().parents[2]
MIGRATIONS = REPO / "backend" / "migrations"


def _required_env(name):
    value = os.environ.get(name)
    if not value:
        pytest.fail(f"{name} is not set. Integration tests need it; `python scripts/dev.py test` provides it.")
    return value


@pytest.fixture
def database_url():
    """A fresh database with the backend's migrations applied, dropped afterwards."""
    admin_url = _required_env("TEST_DATABASE_URL")
    name = f"test_{uuid.uuid4().hex[:12]}"
    with psycopg.connect(admin_url, autocommit=True) as conn:
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
    url = make_conninfo(admin_url, dbname=name)
    try:
        with psycopg.connect(url, autocommit=True) as conn:
            for path in sorted(MIGRATIONS.glob("[0-9][0-9][0-9][0-9]_*.sql")):
                conn.execute(path.read_text(encoding="utf-8"))
        yield url
    finally:
        with psycopg.connect(admin_url, autocommit=True) as conn:
            conn.execute(sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(name)))


@pytest.fixture
def pool(database_url):
    with ConnectionPool(database_url, min_size=1, max_size=2, open=True) as connection_pool:
        yield connection_pool


@pytest.fixture
def kafka_bootstrap():
    return _required_env("TEST_KAFKA_BOOTSTRAP")


@pytest.fixture
def kafka_topics(kafka_bootstrap):
    """Two fresh topics (telemetry, reference) with 2 partitions each, deleted afterwards."""
    from confluent_kafka.admin import AdminClient, NewTopic

    admin = AdminClient({"bootstrap.servers": kafka_bootstrap})
    names = [f"test.telemetry.{uuid.uuid4().hex[:8]}", f"test.reference.{uuid.uuid4().hex[:8]}"]
    for future in admin.create_topics([NewTopic(name, num_partitions=2, replication_factor=1) for name in names]).values():
        future.result(timeout=30)
    yield names
    for future in admin.delete_topics(names).values():
        future.result(timeout=30)
