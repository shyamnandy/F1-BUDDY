"""Anomaly endpoints and admin access (spec §12, §14), on the synthetic race (synthetic_race.py).

The first test reads the session before any detection has run, so this module relies on file order.
"""

import time
import uuid

import jwt
import psycopg
import pytest
from fastapi.testclient import TestClient

from app.auth.limiter import RateLimiter
from app.auth.passwords import hash_password
from app.auth.tokens import verify_token
from app.main import create_app
from synthetic_race import SESSION

pytestmark = pytest.mark.integration

PASSWORD = "a long admin password"
SECRET = "t" * 40


@pytest.fixture(scope="module")
def db(synthetic_race_db):
    return synthetic_race_db[0]


@pytest.fixture(scope="module")
def client(db):
    with TestClient(create_app(db, admin_password_hash=hash_password(PASSWORD), jwt_secret=SECRET)) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def fresh_login_limit(client):
    client.app.state.login_limiter = RateLimiter(limit=5, window_s=60)


def token(client):
    response = client.post("/api/auth/login", json={"password": PASSWORD})
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def admin(client):
    return {"Authorization": f"Bearer {token(client)}"}


@pytest.fixture(scope="module")
def run(client):
    """Detection run through the admin endpoint (the TestClient runs the background task before returning)."""
    response = client.post("/api/admin/anomalies/run", json={"session_key": SESSION}, headers=admin(client))
    assert response.status_code == 202, response.text
    return response.json()


def anomalies(client, **params):
    response = client.get("/api/anomalies", params={"session_key": SESSION, **params})
    assert response.status_code == 200, response.text
    return response.json()


# ------------------------------------------------------------------ before detection

def test_a_session_without_a_detection_run_says_so(client):
    body = anomalies(client)
    assert (body["latest_run"], body["last_completed_run"], body["total"], body["items"]) == (None, None, 0, [])


# ------------------------------------------------------------------ login

def test_login_returns_a_bearer_token_for_one_hour(client):
    response = client.post("/api/auth/login", json={"password": PASSWORD})
    assert response.status_code == 200
    body = response.json()
    assert (body["token_type"], body["expires_in"]) == ("bearer", 3600)
    assert verify_token(body["access_token"], SECRET)["sub"] == "admin"


def test_a_wrong_password_is_refused(client):
    response = client.post("/api/auth/login", json={"password": "not the password"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"
    assert "access_token" not in response.text


def test_the_sixth_attempt_in_a_minute_is_refused_even_with_the_right_password(client):
    codes = [client.post("/api/auth/login", json={"password": "guess"}).status_code for _ in range(5)]
    assert codes == [401] * 5
    response = client.post("/api/auth/login", json={"password": PASSWORD})
    assert response.status_code == 429
    assert response.json()["error"]["code"] == "rate_limited"
    assert 0 < int(response.headers["Retry-After"]) <= 60


def test_a_login_without_a_password_is_invalid(client):
    assert client.post("/api/auth/login", json={}).status_code == 422


# ------------------------------------------------------------------ admin access

@pytest.mark.parametrize("headers", [
    {},
    {"Authorization": "Bearer not-a-token"},
    {"Authorization": "Basic YWRtaW46YWRtaW4="},
    {"Authorization": "Bearer " + jwt.encode({"sub": "admin", "iat": 1, "exp": 2}, SECRET, algorithm="HS256")},  # expired
    {"Authorization": "Bearer " + jwt.encode({"sub": "admin", "iat": int(time.time()), "exp": int(time.time()) + 60},
                                             "another secret of forty characters......", algorithm="HS256")},
], ids=["none", "garbage", "basic", "expired", "other-secret"])
def test_admin_endpoints_need_a_valid_admin_token(client, headers):
    response = client.post("/api/admin/anomalies/run", json={"session_key": SESSION}, headers=headers)
    assert response.status_code == 401
    assert response.json()["error"]["code"] in ("unauthorized", "invalid_token")
    assert response.headers["WWW-Authenticate"] == "Bearer"


def test_admin_access_is_unavailable_when_it_is_not_configured(db):
    for settings in ({"admin_password_hash": "", "jwt_secret": ""},
                     {"admin_password_hash": hash_password(PASSWORD), "jwt_secret": "too-short"}):
        with TestClient(create_app(db, **settings)) as unconfigured:
            login = unconfigured.post("/api/auth/login", json={"password": PASSWORD})
            run = unconfigured.post("/api/admin/anomalies/run", json={"session_key": SESSION},
                                    headers={"Authorization": "Bearer x"})
        assert (login.status_code, run.status_code) == (503, 503)
        assert login.json()["error"]["code"] == run.json()["error"]["code"] == "admin_not_configured"


# ------------------------------------------------------------------ running detection

def test_an_admin_runs_detection_and_the_list_shows_the_completed_run(client, run):
    assert run["session_key"] == SESSION and run["status"] == "RUNNING"
    body = anomalies(client)
    assert body["latest_run"]["detection_run_id"] == run["detection_run_id"]
    assert body["latest_run"]["status"] == "COMPLETED" and body["last_completed_run"] == body["latest_run"]
    assert body["method_version"] == "1.0"
    assert body["total"] == body["latest_run"]["summary"]["anomalies"] == 8
    assert {i["acronym"] for i in body["items"]} == {"ONE"}
    assert all(i["detection_run_id"] == run["detection_run_id"] for i in body["items"])


def test_a_run_for_an_unknown_session_is_not_found(client):
    response = client.post("/api/admin/anomalies/run", json={"session_key": 424242}, headers=admin(client))
    assert response.status_code == 404


def test_a_second_run_while_one_is_running_is_a_conflict(client, db, run):
    running = uuid.uuid4()
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("INSERT INTO anomaly_runs (detection_run_id, session_key, method_version, status) "
                     "VALUES (%s, %s, '1.0', 'RUNNING')", (running, SESSION))
    try:
        response = client.post("/api/admin/anomalies/run", json={"session_key": SESSION}, headers=admin(client))
        assert response.status_code == 409 and response.json()["error"]["code"] == "detection_running"
        assert anomalies(client)["latest_run"]["status"] == "RUNNING"  # the list reports the active run
        assert anomalies(client)["last_completed_run"]["detection_run_id"] == run["detection_run_id"]
    finally:
        with psycopg.connect(db, autocommit=True) as conn:
            conn.execute("DELETE FROM anomaly_runs WHERE detection_run_id = %s", (running,))


# ------------------------------------------------------------------ reading results

def test_filters_narrow_the_list(client, run):
    assert [(i["lap_number"], i["anomaly_type"]) for i in anomalies(client, anomaly_type="rpm_per_gear")["items"]] == [
        (9, "rpm_per_gear")]
    both = anomalies(client, anomaly_type=["rpm_per_gear", "throttle_irregularity"])
    assert {i["anomaly_type"] for i in both["items"]} == {"rpm_per_gear", "throttle_irregularity"} and both["total"] == 2
    assert {i["lap_number"] for i in anomalies(client, lap_number=10)["items"]} == {10}
    assert {i["severity"] for i in anomalies(client, severity="high")["items"]} == {"high"}
    assert anomalies(client, driver_number=2)["total"] == 0


def test_pages_split_the_list_without_overlap(client, run):
    first, second = anomalies(client, limit=3), anomalies(client, limit=3, offset=3)
    assert first["total"] == second["total"] == 8 and len(first["items"]) == len(second["items"]) == 3
    assert not {i["anomaly_id"] for i in first["items"]} & {i["anomaly_id"] for i in second["items"]}
    times = [i["start_date"] for i in anomalies(client)["items"]]
    assert times == sorted(times)  # default order: time


def test_severity_order_puts_the_strongest_first(client, run):
    rank = {"high": 3, "medium": 2, "low": 1}
    items = anomalies(client, order="severity")["items"]
    keys = [(rank[i["severity"]], abs(i["robust_z"])) for i in items]
    assert keys == sorted(keys, reverse=True)


def test_the_list_leaves_out_speed_segments_and_the_detail_has_them(client, run):
    items = anomalies(client, anomaly_type="speed_deficit", lap_number=7)["items"]
    assert len(items) == 1 and "segment" not in items[0]["context"]
    detail = client.get(f"/api/anomalies/{items[0]['anomaly_id']}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["acronym"] == "ONE" and body["explanation"].startswith("Unusual")
    assert len(body["context"]["segment"]["distance_m"]) > 40


def test_a_cutoff_leaves_out_anomalies_on_later_laps(client, run):
    full = anomalies(client)
    assert any(i["lap_number"] > 7 for i in full["items"])  # the cut below has something to remove
    cut = anomalies(client, up_to_lap=7)
    assert cut["items"] and all(i["lap_number"] <= 7 for i in cut["items"])
    assert cut["total"] == sum(1 for i in full["items"] if i["lap_number"] <= 7)
    assert anomalies(client, up_to_lap=7, lap_number=9)["total"] == 0


@pytest.mark.parametrize(("path", "params", "status"), [
    ("/api/anomalies", {"session_key": SESSION, "anomaly_type": "engine_failure"}, 422),
    ("/api/anomalies", {"session_key": SESSION, "severity": "critical"}, 422),
    ("/api/anomalies", {"session_key": SESSION, "order": "random"}, 422),
    ("/api/anomalies", {"session_key": SESSION, "limit": 500}, 422),
    ("/api/anomalies", {"session_key": SESSION, "up_to_lap": 0}, 422),
    ("/api/anomalies", {"session_key": 424242}, 404),
    (f"/api/anomalies/{uuid.uuid4()}", {}, 404),
    ("/api/anomalies/not-a-uuid", {}, 422),
])
def test_bad_requests_are_refused(client, path, params, status):
    response = client.get(path, params=params)
    assert response.status_code == status
    assert "error" in response.json()
