"""The Fan Overview endpoints on the recorded session (race progress; later tasks add the rest)."""

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(recorded_race_db):
    with TestClient(create_app(recorded_race_db, ai_client=None)) as test_client:
        yield test_client


def test_race_progress_gives_every_cars_lap_by_lap_position(client):
    r = client.get("/api/sessions/11377/race-progress").json()
    by = {d["acronym"]: d for d in r["drivers"]}
    assert r["total_laps"] == 51 and len(r["drivers"]) == 22 and r["drivers"][0]["acronym"] == "RUS"
    assert [(p["lap"], p["position"]) for p in by["ANT"]["points"][:1]] == [(1, 17)]
    assert next(p for p in by["PIA"]["points"] if p["lap"] == 30) == {
        "lap": 30, "position": 2, "behind_leader_s": 11.548, "laps_behind": 0}
    assert (len(by["RUS"]["points"]), len(by["STR"]["points"]), by["STR"]["last_lap"], by["STR"]["status"]) == (
        51, 7, 7, "DNF")
    assert [b["compound"] for b in by["RUS"]["stints"]] == ["MEDIUM", "SOFT"]
    assert by["BOT"]["final_position"] == 16 and by["COL"]["final_position"] is None


def test_race_progress_for_an_unknown_session_is_not_found(client):
    assert client.get("/api/sessions/424242/race-progress").status_code == 404


def test_sectors_give_field_bests_and_each_drivers_best_and_median(client):
    r = client.get("/api/sessions/11377/sectors").json()
    assert [(b["sector"], b["time_s"], b["acronym"]) for b in r["field_best"]] == [
        (1, 37.056, "RUS"), (2, 42.615, "RUS"), (3, 24.346, "LAW")]
    rus = next(d for d in r["drivers"] if d["acronym"] == "RUS")
    assert (rus["laps_used"], rus["best"], rus["median"]) == (42, [37.056, 42.615, 25.159], [38.174, 43.782, 25.379])
    assert next(d for d in r["drivers"] if d["acronym"] == "STR")["laps_used"] == 7
    assert max(d["top_speed_kmh"] for d in r["drivers"]) == 349
    assert "Safety Car" in r["provenance"]["sectors"]


def test_the_story_of_the_azerbaijan_race_in_lap_order(client):
    m = client.get("/api/sessions/11377/story").json()["moments"]
    assert [(x["lap"], x["kind"]) for x in m] == [
        (1, "start"), (8, "retirement"), (21, "retirement"), (30, "retirement"), (31, "safety_car"),
        (36, "safety_car"), (36, "retirement"), (36, "retirement"), (37, "retirement"), (49, "fastest_lap"),
        (50, "retirement"), (51, "penalty"), (51, "finish")]
    assert m[0]["detail"] == "RUS leads after lap 1" and m[4]["detail"] == "Laps 31–35"
    assert (m[-1]["title"], m[-1]["detail"]) == ("RUS wins", "By 0.196 s from VER")
    assert m[9]["detail"] == "1:44.916" and m[-2]["title"] == "Penalty for COL"
    assert [x["title"] for x in m if x["lap"] == 36 and x["kind"] == "retirement"] == ["NOR retires", "GAS retires"]


def test_story_for_an_unknown_session_is_not_found(client):
    assert client.get("/api/sessions/424242/story").status_code == 404


def test_fan_takeaways_tell_the_race_in_plain_sentences(client):
    items = client.get("/api/sessions/11377/takeaways").json()["items"]
    assert [i["id"] for i in items] == ["winner", "biggest_gain", "safety_cars", "closest_teammates", "fastest_lap",
                                        "retirements"]
    assert items[0]["text"] == "George Russell won by 0.196 s from Max Verstappen."
    assert items[1]["text"] == "Kimi Antonelli gained 12 places after lap 1 to finish 5th."
    assert items[3]["text"] == "Haas teammates Esteban Ocon and Oliver Bearman finished 0.740 s apart."
    assert items[2]["evidence"] == {"kind": "lap", "lap": 31, "drivers": [], "anomaly_id": None}
    assert items[5]["text"] == "Seven cars retired; the first stopped on lap 8."


def test_engineer_takeaways_name_the_numbers(client):
    items = client.get("/api/sessions/11377/takeaways", params={"persona": "engineer"}).json()["items"]
    assert items[0]["text"].startswith("Official margin 0.196 s; on summed lap times it was 0.316 s")
    assert items[1]["text"] == "Fastest lap 1:44.916, RUS on lap 49, on 18-lap-old softs."
    assert items[2]["text"] == "PIA lost 11 places after lap 1 (2nd to 13th)."
    assert items[3]["text"] == "Anomaly detection hasn't run for this session." and items[3]["evidence"]["anomaly_id"] is None


def test_a_bad_persona_is_refused(client):
    assert client.get("/api/sessions/11377/takeaways", params={"persona": "boss"}).status_code == 422


def test_pace_matches_the_classified_laps(client):
    r = client.get("/api/sessions/11377/pace")
    assert r.status_code == 200
    pace = r.json()
    laps = client.get("/api/sessions/11377/laps").json()
    assert pace["total_laps"] == len(laps)
    assert pace["clean_laps"] == sum(1 for lap in laps if lap["clean"])
    for row in pace["drivers"]:
        mine = [lap for lap in laps if lap["driver_number"] == row["driver_number"]]
        assert row["clean_laps"] == sum(1 for lap in mine if lap["clean"])
        assert row["laps"] == len(mine)
    assert pace["ranked"] == sum(1 for row in pace["drivers"] if row["rank"] is not None)
    assert "clean laps only" in pace["provenance"]["pace"]


def test_pace_unknown_session_is_404(client):
    r = client.get("/api/sessions/999999/pace")
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"


# ------------------------------------------------------------------ live mode: up_to_lap (live demo redesign §7.4)

def _order_at(client, lap):
    return [row["driver_number"] for row in client.get("/api/sessions/11377/state", params={"lap": lap}).json()["order"]]


def test_pace_up_to_a_lap_uses_only_the_laps_run_so_far(client):
    r = client.get("/api/sessions/11377/pace", params={"up_to_lap": 29})
    assert r.status_code == 200
    rows = r.json()["drivers"]
    assert all(row["laps"] <= 29 for row in rows)
    assert all(row["best_clean_lap"] is None or row["best_clean_lap"] <= 29 for row in rows)
    assert any(row["best_clean_lap"] is not None for row in rows)  # clean laps 28-29 (telemetry covers 28-32)
    assert [row["driver_number"] for row in rows] == _order_at(client, 29)  # running order, not the result


def test_pace_without_a_cutoff_is_the_whole_race(client):
    full = client.get("/api/sessions/11377/pace").json()
    assert max(row["laps"] for row in full["drivers"]) == 51
    assert client.get("/api/sessions/11377/pace", params={"up_to_lap": 29}).json() != full
    assert client.get("/api/sessions/11377/pace").json() == full  # the cut didn't replace the cached full table


def test_sectors_up_to_a_lap_use_only_the_laps_run_so_far(client):
    full = client.get("/api/sessions/11377/sectors").json()
    r = client.get("/api/sessions/11377/sectors", params={"up_to_lap": 5}).json()
    assert all(d["laps_used"] <= 4 for d in r["drivers"])  # laps 2-5: lap 1 is never a racing lap
    assert any(d["laps_used"] > 0 for d in r["drivers"])
    for cut, whole in zip(r["field_best"], full["field_best"]):
        assert cut["time_s"] >= whole["time_s"]
    assert r["field_best"] != full["field_best"]
    assert [d["driver_number"] for d in r["drivers"]] == _order_at(client, 5)


@pytest.mark.parametrize("path", ["pace", "sectors"])
@pytest.mark.parametrize("value", [0, 201])
def test_a_cutoff_out_of_range_is_refused(client, path, value):
    assert client.get(f"/api/sessions/11377/{path}", params={"up_to_lap": value}).status_code == 422


def test_live_pace_reuses_the_assistants_context_instead_of_classifying_again(client, monkeypatch):
    # Classifying runs the telemetry completeness query (seconds on Render); a live dashboard asks for a new cut
    # every lap, so the cut is taken from the cached race context instead.
    from app.services import race_state_service, session_cache
    session_cache.clear()
    calls = []
    real = race_state_service.classify
    monkeypatch.setattr(race_state_service, "classify", lambda *a, **k: calls.append(a) or real(*a, **k))
    first = client.get("/api/sessions/11377/pace", params={"up_to_lap": 27})
    second = client.get("/api/sessions/11377/pace", params={"up_to_lap": 28})
    assert first.status_code == second.status_code == 200 and calls == []
    assert all(row["laps"] <= 28 for row in second.json()["drivers"])
