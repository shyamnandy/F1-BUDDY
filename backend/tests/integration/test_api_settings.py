"""Site settings: the in-page logo and the tab icon every visitor sees, which only the admin can change."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.auth.limiter import RateLimiter
from app.auth.passwords import hash_password
from app.main import create_app

pytestmark = pytest.mark.integration

PASSWORD = "a long admin password"
DEFAULTS = {"logo": "side", "favicon": "orange"}
SECRET = "t" * 40


@pytest.fixture(scope="module")
def db(synthetic_race_db):
    return synthetic_race_db[0]


@pytest.fixture(scope="module")
def client(db):
    with TestClient(create_app(db, admin_password_hash=hash_password(PASSWORD), jwt_secret=SECRET)) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def reset_settings(client, db):
    client.app.state.login_limiter = RateLimiter(limit=5, window_s=60)
    yield
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("UPDATE site_settings SET logo = 'side', favicon = 'orange'")


def admin(client):
    response = client.post("/api/auth/login", json={"password": PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_the_defaults_are_the_side_view_and_the_orange_tab_icon(client):
    response = client.get("/api/settings")
    assert response.status_code == 200
    assert response.json() == DEFAULTS


def test_the_admin_switches_the_logo_for_every_visitor(client):
    response = client.post("/api/admin/settings", json={"logo": "front"}, headers=admin(client))
    assert response.status_code == 200, response.text
    assert response.json() == {"logo": "front", "favicon": "orange"}
    assert client.get("/api/settings").json() == {"logo": "front", "favicon": "orange"}

    client.post("/api/admin/settings", json={"logo": "side"}, headers=admin(client))
    assert client.get("/api/settings").json() == DEFAULTS


@pytest.mark.parametrize("favicon", ["side", "front", "orange"])
def test_the_admin_sets_the_tab_icon_apart_from_the_logo(client, favicon):
    client.post("/api/admin/settings", json={"logo": "front"}, headers=admin(client))
    response = client.post("/api/admin/settings", json={"favicon": favicon}, headers=admin(client))
    assert response.status_code == 200, response.text
    assert client.get("/api/settings").json() == {"logo": "front", "favicon": favicon}


def test_both_can_change_at_once(client):
    response = client.post("/api/admin/settings", json={"logo": "front", "favicon": "side"}, headers=admin(client))
    assert response.json() == {"logo": "front", "favicon": "side"}


def test_changing_the_logo_needs_the_admin(client):
    response = client.post("/api/admin/settings", json={"logo": "front"})
    assert response.status_code == 401
    assert client.get("/api/settings").json() == DEFAULTS


@pytest.mark.parametrize("body", [{"logo": "orange"}, {"favicon": "purple"}, {}, {"logo": None},
                                  {"logo": "front", "theme": "dark"}])
def test_only_known_values_are_accepted(client, body):
    response = client.post("/api/admin/settings", json=body, headers=admin(client))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
    assert client.get("/api/settings").json() == DEFAULTS
