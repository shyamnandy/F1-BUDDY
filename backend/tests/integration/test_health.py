"""GET /health (spec §12): 200 whenever the API and database work, even if a worker is down."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.main import create_app

pytestmark = pytest.mark.integration


def get_health(database_url):
    with TestClient(create_app(database_url)) as client:
        response = client.get("/health")
    return response.status_code, response.json()


def test_missing_workers_are_reported_but_health_stays_200(migrated_database):
    status, body = get_health(migrated_database)

    assert status == 200
    assert (body["status"], body["db"]) == ("degraded", "ok")
    assert body["consumer"] == {"alive": False, "last_poll_age_s": None, "broker_connected": None}
    assert body["producer"] == {"alive": False, "last_heartbeat_age_s": None, "state": None}


def test_fresh_heartbeats_mark_both_workers_alive(migrated_database):
    with psycopg.connect(migrated_database, autocommit=True) as conn:
        conn.execute("INSERT INTO consumer_status (consumer_id, last_poll, broker_connected) VALUES ('c', now(), true)")
        conn.execute("INSERT INTO producer_status (producer_id, mode, state, last_heartbeat) "
                     "VALUES ('p', 'worker', 'idle', now())")

    status, body = get_health(migrated_database)

    assert (status, body["status"]) == (200, "ok")
    assert body["consumer"]["alive"] and body["consumer"]["broker_connected"] is True
    assert body["consumer"]["last_poll_age_s"] < 5
    assert body["producer"]["alive"] and body["producer"]["state"] == "idle"


def test_a_heartbeat_older_than_30_seconds_means_offline(migrated_database):
    with psycopg.connect(migrated_database, autocommit=True) as conn:
        conn.execute("INSERT INTO producer_status (producer_id, mode, state, last_heartbeat) "
                     "VALUES ('p', 'worker', 'RUNNING', now() - interval '45 seconds')")

    status, body = get_health(migrated_database)

    assert status == 200
    assert body["producer"]["alive"] is False
    assert body["producer"]["last_heartbeat_age_s"] >= 45


def test_an_unreachable_database_returns_503():
    status, body = get_health("postgresql://f1:wrong@127.0.0.1:1/f1?connect_timeout=1")

    assert status == 503
    assert body["db"] == "down"
