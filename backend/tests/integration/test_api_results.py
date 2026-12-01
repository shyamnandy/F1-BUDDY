"""GET /api/sessions/{key}/results: the official classification (OpenF1 session_result), on the recorded session."""

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(recorded_race_db):
    with TestClient(create_app(recorded_race_db, ai_client=None)) as test_client:
        yield test_client


def test_the_official_classification_lists_every_driver_in_finishing_order(client):
    rows = client.get("/api/sessions/11377/results").json()
    assert len(rows) == 22
    assert [(r["position"], r["acronym"]) for r in rows[:3]] == [(1, "RUS"), (2, "VER"), (3, "HAD")]
    assert rows[0]["gap_to_leader_s"] == 0 and rows[1]["gap_to_leader_s"] == 0.196
    assert rows[0]["points"] == 25.0 and rows[0]["team_colour"] and rows[0]["duration_s"] == 5882.143
    # Bortoleto finished 13th on the road but is 15th officially: a time penalty, which lap timing can't show.
    assert next(r for r in rows if r["acronym"] == "BOR")["position"] == 15


def test_retirements_carry_their_status_and_unclassified_cars_come_last(client):
    rows = client.get("/api/sessions/11377/results").json()
    bottas = next(r for r in rows if r["acronym"] == "BOT")
    # Retired, but far enough into the race to be classified.
    assert (bottas["position"], bottas["status"], bottas["laps"], bottas["gap_to_leader_s"]) == (16, "DNF", 49, None)
    unclassified = rows[16:]
    # Most laps first; unclassified cars have no official order beyond that (GAS and NOR both did 35).
    assert {r["acronym"] for r in unclassified} == {"COL", "GAS", "NOR", "ALB", "ALO", "STR"}
    assert [r["laps"] for r in unclassified] == sorted((r["laps"] for r in unclassified), reverse=True)
    assert all(r["position"] is None and r["status"] == "DNF" for r in unclassified)


def test_an_unknown_session_is_not_found(client):
    assert client.get("/api/sessions/424242/results").status_code == 404
