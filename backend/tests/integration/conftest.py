import os
import uuid

import psycopg
import pytest
from psycopg import sql
from psycopg.conninfo import make_conninfo


@pytest.fixture
def empty_database():
    """A brand-new, empty database for one test, dropped afterwards."""
    admin_url = os.environ.get("TEST_DATABASE_URL")
    if not admin_url:
        pytest.fail("TEST_DATABASE_URL is not set. Integration tests need a real Postgres; "
                    "`python scripts/dev.py test` starts one.")
    name = f"test_{uuid.uuid4().hex[:12]}"
    with psycopg.connect(admin_url, autocommit=True) as conn:
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
    try:
        yield make_conninfo(admin_url, dbname=name)
    finally:
        with psycopg.connect(admin_url, autocommit=True) as conn:
            conn.execute(sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(name)))


@pytest.fixture(scope="module")
def synthetic_race_db():
    """(url, laps): a database holding the synthetic race (synthetic_race.py), fed through the real consumer.
    One per test module; dropped afterwards."""
    from psycopg_pool import ConnectionPool

    from app.database.migrate import apply_migrations
    from app.kafka.message_handler import BatchProcessor
    from synthetic_race import seed

    admin_url = os.environ.get("TEST_DATABASE_URL") or pytest.fail("TEST_DATABASE_URL is not set")
    name = f"test_{uuid.uuid4().hex[:12]}"
    with psycopg.connect(admin_url, autocommit=True) as conn:
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
    url = make_conninfo(admin_url, dbname=name)
    try:
        apply_migrations(url)
        with ConnectionPool(url, min_size=1, max_size=2, open=True) as seeding_pool:
            laps = seed(BatchProcessor(seeding_pool))
        yield url, laps
    finally:
        with psycopg.connect(admin_url, autocommit=True) as conn:
            conn.execute(sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(name)))


@pytest.fixture(scope="module")
def recorded_race_db():
    """A database holding the recorded MVP session (reference data, plus VER and RUS car data for laps 28-32),
    fed through the real consumer. One per test module; dropped afterwards."""
    from psycopg_pool import ConnectionPool

    from app.database.migrate import apply_migrations
    from app.kafka.message_handler import BatchProcessor
    from events_factory import car_events, messages, reference_events

    admin_url = os.environ.get("TEST_DATABASE_URL") or pytest.fail("TEST_DATABASE_URL is not set")
    name = f"test_{uuid.uuid4().hex[:12]}"
    with psycopg.connect(admin_url, autocommit=True) as conn:
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
    url = make_conninfo(admin_url, dbname=name)
    try:
        apply_migrations(url)
        with ConnectionPool(url, min_size=1, max_size=2, open=True) as seeding_pool:
            processor = BatchProcessor(seeding_pool)
            batch = messages(reference_events(), topic="f1.session.reference")
            batch += messages(car_events(3) + car_events(63), topic="f1.telemetry.raw")
            for i in range(0, len(batch), 500):
                assert processor.process(batch[i:i + 500]).dead_letters == []
        yield url
    finally:
        with psycopg.connect(admin_url, autocommit=True) as conn:
            conn.execute(sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(name)))


@pytest.fixture
def migrated_database(empty_database):
    from app.database.migrate import apply_migrations

    apply_migrations(empty_database)
    return empty_database


@pytest.fixture
def pool(migrated_database):
    from psycopg_pool import ConnectionPool

    with ConnectionPool(migrated_database, min_size=1, max_size=2, open=True) as connection_pool:
        yield connection_pool


@pytest.fixture
def kafka_bootstrap():
    value = os.environ.get("TEST_KAFKA_BOOTSTRAP")
    if not value:
        pytest.fail("TEST_KAFKA_BOOTSTRAP is not set; `python scripts/dev.py test` provides it.")
    return value


@pytest.fixture
def kafka_topics(kafka_bootstrap):
    """Fresh telemetry, reference and DLQ topics (2 partitions each), deleted afterwards."""
    from confluent_kafka.admin import AdminClient, NewTopic

    admin = AdminClient({"bootstrap.servers": kafka_bootstrap})
    suffix = uuid.uuid4().hex[:8]
    names = {"telemetry": f"test.telemetry.{suffix}", "reference": f"test.reference.{suffix}", "dlq": f"test.dlq.{suffix}"}
    for future in admin.create_topics([NewTopic(n, num_partitions=2, replication_factor=1) for n in names.values()]).values():
        future.result(timeout=30)
    yield names
    for future in admin.delete_topics(list(names.values())).values():
        future.result(timeout=30)
