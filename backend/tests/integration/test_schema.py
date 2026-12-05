"""The repository's migrations build the spec's MVP schema (§8.2) and enforce its rules."""

import uuid
from pathlib import Path

import psycopg
import pytest

from app.database.migrate import apply_migrations

pytestmark = pytest.mark.integration

REPO_MIGRATIONS = Path(__file__).resolve().parents[2] / "migrations"


@pytest.fixture
def migrated_database(empty_database):
    apply_migrations(empty_database, REPO_MIGRATIONS)
    return empty_database


def test_migrations_create_every_mvp_table(migrated_database):
    spec_tables = {
        "sessions", "session_drivers", "telemetry", "laps", "stints", "pit_stops",
        "race_control_messages", "weather", "session_results", "race_periods", "anomaly_runs", "anomalies",
        "producer_commands", "producer_status", "producer_runs", "replay_checkpoints",
        "replay_progress", "consumer_status", "ai_usage", "ai_query_log", "site_settings",
    }
    with psycopg.connect(migrated_database) as conn:
        tables = {row[0] for row in conn.execute(
            "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")}
    assert spec_tables - tables == set()


def insert_run(conn, status):
    conn.execute(
        "INSERT INTO producer_runs (replay_id, session_key, status, mode) VALUES (%s, 11377, %s, 'paced')",
        (uuid.uuid4(), status),
    )


def test_only_one_producer_run_can_be_active(migrated_database):
    with psycopg.connect(migrated_database, autocommit=True) as conn:
        insert_run(conn, "COMPLETED")
        insert_run(conn, "RUNNING")
        with pytest.raises(psycopg.errors.UniqueViolation):
            insert_run(conn, "STARTING")
        # Finished runs never block a new one.
        insert_run(conn, "FAILED")


def test_telemetry_needs_its_session_driver_row(migrated_database):
    row = (uuid.uuid4(), 11377, 3, "2026-09-26T12:00:00+00:00", uuid.uuid4())
    insert = ("INSERT INTO telemetry (event_id, session_key, driver_number, date, replay_id, ingested_at) "
              "VALUES (%s, %s, %s, %s, %s, now())")
    with psycopg.connect(migrated_database, autocommit=True) as conn:
        with pytest.raises(psycopg.errors.ForeignKeyViolation):
            conn.execute(insert, row)
        # Parent stubs (spec §6.4): a bare session and driver row are enough.
        conn.execute("INSERT INTO sessions (session_key) VALUES (11377)")
        conn.execute("INSERT INTO session_drivers (session_key, driver_number) VALUES (11377, 3)")
        conn.execute(insert, row)
