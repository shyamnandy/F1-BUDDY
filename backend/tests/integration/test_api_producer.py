"""Admin producer commands (spec §12): queued in producer_commands for the producer to pick up."""

import json

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.auth.limiter import RateLimiter
from app.auth.passwords import hash_password
from app.main import create_app
from synthetic_race import SESSION

pytestmark = pytest.mark.integration

PASSWORD = "a long admin password"
SECRET = "t" * 40
OFFLINE = "The producer is offline, so it can't take commands."


@pytest.fixture(scope="module")
def db(synthetic_race_db):
    return synthetic_race_db[0]


@pytest.fixture(scope="module")
def client(db):
    with TestClient(create_app(db, admin_password_hash=hash_password(PASSWORD), jwt_secret=SECRET)) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def clean_tables(client, db):
    client.app.state.login_limiter = RateLimiter(limit=5, window_s=60)
    yield
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("DELETE FROM producer_commands")
        conn.execute("DELETE FROM producer_status")


def admin(client):
    response = client.post("/api/auth/login", json={"password": PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def producer_alive(db, age_s=0):
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("INSERT INTO producer_status (producer_id, state, last_heartbeat) "
                     "VALUES ('p1', 'idle', now() - make_interval(secs => %s)) "
                     "ON CONFLICT (producer_id) DO UPDATE SET last_heartbeat = EXCLUDED.last_heartbeat", (age_s,))


def post(client, body):
    return client.post("/api/admin/producer/commands", json=body, headers=admin(client))


START = {"session_key": SESSION, "mode": "backfill", "speed": 2, "drivers": [1]}


def test_commands_need_an_admin_token(client):
    assert client.post("/api/admin/producer/commands", json={"command": "stop"}).status_code == 401
    assert client.get("/api/admin/producer/commands/1").status_code == 401


def test_start_is_refused_while_the_producer_is_offline(client, db):
    r = post(client, {"command": "start", "args": START})
    assert r.status_code == 503
    assert r.json()["error"] == {"code": "producer_offline", "message": OFFLINE, "details": None}
    producer_alive(db, age_s=120)  # a stale heartbeat is offline too
    assert post(client, {"command": "stop"}).status_code == 503


def test_start_is_queued_when_the_producer_is_alive(client, db):
    producer_alive(db)
    r = post(client, {"command": "start", "args": START})
    assert r.status_code == 202
    queued = r.json()
    assert queued["command"] == "start" and queued["status"] == "pending"
    with psycopg.connect(db) as conn:
        status, args = conn.execute("SELECT status, args FROM producer_commands WHERE id = %s",
                                    (queued["command_id"],)).fetchone()
    assert status == "pending" and args == START
    got = client.get(f"/api/admin/producer/commands/{queued['command_id']}", headers=admin(client)).json()
    assert got["status"] == "pending" and got["result"] is None and got["args"] == START
    assert got["error"] is None and got["finished_at"] is None and got["created_at"]


@pytest.mark.parametrize("args", [{"session_key": SESSION, "speed": 0}, {"session_key": SESSION, "x": 1},
                                  {"session_key": SESSION, "drivers": [100]}, {"session_key": SESSION, "drivers": []},
                                  {}])
def test_invalid_start_args_are_422(client, db, args):
    producer_alive(db)
    r = post(client, {"command": "start", "args": args})
    assert r.status_code == 422 and r.json()["error"]["code"] == "validation_error"
    assert r.json()["error"]["message"].startswith("Invalid start arguments")


def test_resume_takes_an_optional_replay_id(client, db):
    producer_alive(db)
    assert post(client, {"command": "resume"}).status_code == 202
    assert post(client, {"command": "resume", "args": {"replay_id": "not-a-uuid"}}).status_code == 422
    ok = post(client, {"command": "resume", "args": {"replay_id": "3f2b1c5e-8a4d-4c7e-9b1a-0d6e5f4a3b2c"}})
    assert ok.status_code == 202


def test_pause_and_stop_take_no_args(client, db):
    producer_alive(db)
    assert post(client, {"command": "pause", "args": {"a": 1}}).status_code == 422
    assert post(client, {"command": "stop", "args": {"a": 1}}).status_code == 422
    assert post(client, {"command": "pause"}).status_code == 202


def test_unknown_command_is_422(client, db):
    producer_alive(db)
    assert post(client, {"command": "explode"}).status_code == 422


def test_unknown_command_id_is_404(client):
    r = client.get("/api/admin/producer/commands/987654", headers=admin(client))
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"


def test_command_result_is_reported(client, db):
    producer_alive(db)
    command_id = post(client, {"command": "start", "args": START}).json()["command_id"]
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("UPDATE producer_commands SET status = 'accepted', result = %s, finished_at = now() "
                     "WHERE id = %s", (json.dumps({"replay_id": "x"}), command_id))
    got = client.get(f"/api/admin/producer/commands/{command_id}", headers=admin(client)).json()
    assert got["status"] == "accepted" and got["result"] == {"replay_id": "x"} and got["finished_at"]
