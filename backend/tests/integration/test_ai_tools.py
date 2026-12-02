"""The assistant's tools (spec §11.4) on the recorded MVP session. Expected values match the Phase 5 analytics tests:
VER's clean laps are 28-30 (107.370, 107.307, 107.290 s), RUS's fastest clean lap is 30 (106.937 s), the
lap-28 gap is 0.365 s, and the Safety Cars cover laps 31-35 and 36-38."""

import json
from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest
from psycopg_pool import ConnectionPool

from app.ai.context import build_context, context_block
from app.ai.tools import REGISTRY, ToolEnv, declarations, execute
from app.anomaly_detection.detector import execute_run, start_run

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def env(recorded_race_db):
    with ConnectionPool(recorded_race_db, min_size=1, max_size=3, open=True) as pool:
        with pool.connection() as conn:
            ai = build_context(conn, 11377)
        yield ToolEnv(pool, ai)


def call(env, name, **arguments):
    outcome = execute(name, arguments, env)
    assert not outcome.is_error, outcome.result
    assert len(json.dumps(outcome.result)) < 8000, "results stay compact (about 2k tokens)"
    return outcome.result


def error(env, name, **arguments):
    outcome = execute(name, arguments, env)
    assert outcome.is_error
    return outcome.result


# ------------------------------------------------------------------ context

def test_the_context_names_the_session_roster_periods_and_limitations(env):
    text = context_block(env.ai, drivers=[3], laps=[28])
    assert "2026 Baku Race" in text and "51 laps" in text
    assert "3 VER Max VERSTAPPEN (Red Bull Racing)" in text and "63 RUS George RUSSELL" in text
    assert "Safety Car laps 31-35; Safety Car laps 36-38" in text
    assert "selected drivers: 3 VER" in text and "selected laps: 28" in text
    assert "3.7 Hz" in text and "No DRS" in text


def test_the_context_says_which_page_and_lap_the_user_is_looking_at(env):
    assert "The user is on the Driver Comparison page, looking at the race at lap 30 of 51." in context_block(
        env.ai, page="compare", at_lap=30)
    assert "The user is on the Overview page." in context_block(env.ai, page="overview")
    assert "The user is looking at the race at lap 30 of 51." in context_block(env.ai, at_lap=30)
    assert "The user is" not in context_block(env.ai)


def test_every_tool_of_the_spec_is_declared_with_a_schema():
    names = {d["name"] for d in declarations()}
    assert names == {"get_lap_times", "compare_drivers", "analyze_lap", "analyze_speed", "analyze_braking",
                     "analyze_throttle", "analyze_rpm", "get_anomalies", "analyze_race_event", "lookup_knowledge",
                     "get_race_result", "get_running_order", "get_race_control", "get_circuit_profile",
                     "get_sector_benchmark"}
    for d in declarations():
        assert d["type"] == "function" and d["parameters"]["type"] == "object" and len(d["description"]) > 40
        assert set(d["parameters"]["required"]) <= set(d["parameters"]["properties"])
    assert set(REGISTRY) == names


# ------------------------------------------------------------------ lap times

def test_lap_times_list_each_lap_with_its_status(env):
    ver = call(env, "get_lap_times", drivers=["Verstappen"], clean_only=True)["drivers"][0]
    assert (ver["driver_number"], ver["acronym"]) == (3, "VER")
    assert ver["laps"] == [[28, 107.37, "clean"], [29, 107.307, "clean"], [30, 107.29, "clean"]]
    assert ver["fastest_clean"] == {"lap": 30, "time_s": 107.29} and ver["median_clean_s"] == 107.307
    everything = call(env, "get_lap_times", drivers=[3, "RUS"])["drivers"]
    lap31 = next(row for row in everything[0]["laps"] if row[0] == 31)
    assert lap31[2] == "in_lap, race_period:SC" and everything[1]["acronym"] == "RUS"


# ------------------------------------------------------------------ comparison and lap analysis

def test_compare_drivers_on_the_same_lap(env):
    result = call(env, "compare_drivers", driver_a="VER", driver_b="RUS", mode="same_lap", laps="28")
    assert result["lap_gap"] == {"faster": "RUS", "by_s": 0.365} and len(result["zones"]) == 9
    assert (result["laps"]["VER"]["lap"], result["laps"]["RUS"]["lap"]) == (28, 28)
    assert "trace" not in result and result["data_used"]["telemetry_samples"] > 700


def test_comparisons_name_who_gained_instead_of_using_signs(env):
    # A signed "losses for A" list let a model reverse the direction in its summary (verification notes §11).
    result = call(env, "compare_drivers", driver_a="VER", driver_b="RUS", mode="same_lap", laps="28")
    # Same recorded telemetry as the live check, where these stretches were Turn 7, Turn 1 to Turn 2 and Turn 11
    # (this database has no circuit data, so its zones are "Zone N").
    assert [g["seconds"] for g in result["time_gained"]["RUS"]] == [0.196, 0.192, 0.167]
    assert [g["seconds"] for g in result["time_gained"]["VER"]] == [0.237, 0.204, 0.145]
    turn1 = result["zones"][0]
    assert turn1["label"] == "Zone 1" and turn1["VER"]["onset_m"] == 160.0 and turn1["RUS"]["onset_m"] == 150.0
    assert turn1["brakes_later"] == {"driver": "VER", "by_m": 10.0}
    assert turn1["higher_minimum_speed"] == {"driver": "RUS", "by_kmh": 5.7}
    assert all(set(s) == {"sector", "faster", "by_s"} for s in result["sector_gaps"])
    assert not any("sign" in key for key in result)


def test_compare_drivers_defaults_to_each_drivers_fastest_clean_lap(env):
    result = call(env, "compare_drivers", driver_a="3", driver_b="63")
    assert (result["laps"]["VER"]["lap"], result["laps"]["RUS"]["lap"]) == (30, 30)
    assert result["lap_gap"] == {"faster": "RUS", "by_s": 0.353}


def test_analyze_lap_reports_one_lap_without_its_trace(env):
    result = call(env, "analyze_lap", driver="VER", lap=28)
    assert result["lap_duration_s"] == 107.37 and len(result["zones"]) == 9
    assert result["conditions"] == {"compound": "MEDIUM", "tyre_age_laps": 27, "track_temperature_c": 43.6}
    assert result["stint"]["clean_laps"] == [28, 29, 30] and "trace" not in result
    assert all("onset_m" in z and "min_speed_kmh" in z for z in result["zones"])


@pytest.mark.parametrize(("tool", "lap_key", "zone_key"), [
    ("analyze_speed", "max_speed_kmh", "min_speed_kmh"), ("analyze_braking", "braking_events", "onset_m"),
    ("analyze_throttle", "full_throttle_share", "throttle_pickup_m"), ("analyze_rpm", "rpm_by_gear", "min_gear")])
def test_channel_tools_report_their_channel_for_both_drivers(env, tool, lap_key, zone_key):
    result = call(env, tool, driver="VER", laps=[28, 29], compare_driver="RUS")
    ver, rus = result["drivers"]
    assert [lap["lap"] for lap in ver["laps"]] == [28, 29] and [lap["lap"] for lap in rus["laps"]] == [28, 29]
    assert all(lap_key in lap and any(zone_key in z for z in lap["zones"]) for lap in ver["laps"] + rus["laps"])


def test_a_lap_range_uses_its_clean_laps(env):
    result = call(env, "analyze_throttle", driver="VER", lap_range="25-35")
    assert [lap["lap"] for lap in result["drivers"][0]["laps"]] == [28, 29, 30]
    assert "the 3 clean laps only" in result["limitations"][0]
    assert 0.5 < result["drivers"][0]["laps"][0]["full_throttle_share"] < 0.9


# ------------------------------------------------------------------ race events and anomalies

def test_race_events_report_each_safety_car(env):
    result = call(env, "analyze_race_event", period_type="SC", drivers=["VER"])
    assert [(e["period_type"], e["start_lap"], e["end_lap"]) for e in result["events"]] == [("SC", 31, 35),
                                                                                           ("SC", 36, 38)]
    first = result["events"][0]
    assert [p["acronym"] for p in first["pace"]] == ["VER"] and first["pace"][0]["median_before_s"] == 107.307
    assert "change_s" not in first["pace"][0]  # no signed change for the model to misread
    assert call(env, "analyze_race_event", index=2)["events"][0]["start_lap"] == 36
    assert call(env, "analyze_race_event", period_type="VSC")["events"] == []


def test_anomalies_say_when_detection_has_not_run(env):
    result = call(env, "get_anomalies", driver="VER")
    assert result["detection"] is None and "has not completed" in result["note"]


def test_anomalies_come_from_the_stored_results(synthetic_race_db):
    with ConnectionPool(synthetic_race_db[0], min_size=1, max_size=2, open=True) as pool:
        execute_run(pool, start_run(pool, 990001), 990001)
        with pool.connection() as conn:
            env = ToolEnv(pool, build_context(conn, 990001))
        result = call(env, "get_anomalies", driver="ONE", types=["rpm_per_gear"])
    assert (result["total"], result["items"][0]["lap"], result["items"][0]["type"]) == (1, 9, "rpm_per_gear")
    assert result["detection"]["drivers_analysed"] == 2 and result["items"][0]["explanation"].startswith("Unusual")


# ------------------------------------------------------------------ knowledge

def test_knowledge_is_one_more_tool(env):
    result = call(env, "lookup_knowledge", topic="regulations_2026")
    assert "Straight Mode" in result["text"] and "context, not a measurement" in result["note"]


# ------------------------------------------------------------------ failures become error results

@pytest.mark.parametrize(("name", "arguments", "code"), [
    ("analyze_lap", {"driver": "VER", "lap": 0}, "invalid_arguments"),
    ("analyze_lap", {"driver": "VER"}, "invalid_arguments"),
    ("analyze_lap", {"driver": "VER", "lap": 28, "session": 1}, "invalid_arguments"),
    ("analyze_lap", {"driver": "Schumacher", "lap": 28}, "unknown_driver"),
    ("analyze_lap", {"driver": "VER", "lap": 20}, "unavailable"),  # no car data seeded for lap 20
    ("compare_drivers", {"driver_a": "VER", "driver_b": "VER"}, "unavailable"),
    ("compare_drivers", {"driver_a": "VER", "driver_b": "RUS", "mode": "same_lap"}, "unavailable"),
    ("analyze_speed", {"driver": "VER"}, "invalid_arguments"),
    ("analyze_speed", {"driver": "VER", "laps": [1, 2, 3, 4, 5, 6]}, "invalid_arguments"),
    ("get_anomalies", {"types": ["engine_failure"]}, "invalid_arguments"),
    ("lookup_knowledge", {"topic": "gossip"}, "invalid_arguments"),
    ("delete_everything", {}, "unknown_tool"),
])
def test_bad_calls_become_error_results_not_exceptions(env, name, arguments, code):
    result = error(env, name, **arguments)
    assert result["error"] == code and (result.get("message") or result.get("details"))


def test_the_race_result_is_the_official_classification(env):
    r = call(env, "get_race_result")
    first, second = r["classification"][:2]
    assert (first["acronym"], first["position"], first["points"]) == ("RUS", 1, 25.0)
    assert (second["acronym"], second["behind_winner_s"]) == ("VER", 0.196)
    bottas = next(c for c in r["classification"] if c["acronym"] == "BOT")
    assert (bottas["position"], bottas["status"], bottas["laps"]) == (16, "DNF", 49)
    assert len(r["classification"]) == 22 and "penalties" in r["evidence"]["source"]


def test_the_race_result_narrows_to_drivers(env):
    assert [(c["acronym"], c["position"]) for c in call(env, "get_race_result", drivers=["HAM", "Leclerc"])[
        "classification"]] == [("LEC", 4), ("HAM", 6)]


def test_the_running_order_is_derived_and_says_so(env):
    r = call(env, "get_running_order", lap=30)
    assert [o["acronym"] for o in r["order"][:3]] == ["RUS", "PIA", "VER"] and r["track_status"] == "GREEN"
    assert r["order"][1]["behind_leader_s"] == 11.548
    assert (r["fastest_lap_so_far"]["acronym"], r["fastest_lap_so_far"]["time_s"]) == ("RUS", 106.937)
    assert any("get_race_result" in note for note in r["limitations"])


def test_the_running_order_for_chosen_drivers_keeps_their_positions(env):
    assert [(o["acronym"], o["position"]) for o in call(env, "get_running_order", lap=30, drivers=["VER"])[
        "order"]] == [("VER", 3)]


def test_race_control_finds_the_penalty(env):
    r = call(env, "get_race_control", kind="penalties")
    assert r["total"] == 1 and r["messages"][0]["lap"] == 51
    assert "10 SECOND TIME PENALTY FOR CAR 43 (COL)" in r["messages"][0]["message"]


def test_race_control_by_driver_reads_car_numbers_from_the_text(env):
    assert [m["lap"] for m in call(env, "get_race_control", kind="investigations", driver="BOR")[
        "messages"]] == [41, 48, 51]
    assert [m["lap"] for m in call(env, "get_race_control", kind="track_limits", driver="5")[
        "messages"]] == [42, 51, 51]


def test_race_control_caps_long_lists_and_hides_blue_flags_unless_asked(env):
    flags = call(env, "get_race_control", kind="flags")
    assert (flags["total"], flags["returned"]) == (85, 25)
    assert not any("BLUE FLAG" in m["message"] for m in call(env, "get_race_control", laps="25-30")["messages"])
    assert call(env, "get_race_control", kind="safety_car")["total"] == 4
    assert any("get_race_result" in note for note in call(env, "get_race_control")["limitations"])


def test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags(env):
    # m8: blue flags were dropped by their text, so "all" also hid a stewards' penalty that mentions them.
    at = datetime(2026, 9, 26, 12, 30, tzinfo=UTC)
    messages = [
        {"date": at, "lap_number": 40, "category": "Flag", "flag": "BLUE", "driver_number": 14,
         "message": "WAVED BLUE FLAG FOR CAR 14 (ALO) TIMED AT 12:30:00"},
        {"date": at + timedelta(minutes=5), "lap_number": 42, "category": "Other", "flag": None, "driver_number": 14,
         "message": "FIA STEWARDS: 5 SECOND TIME PENALTY FOR CAR 14 (ALO) - IGNORING BLUE FLAGS"},
    ]
    staged = ToolEnv(env.pool, replace(env.ai, analytics=replace(env.ai.analytics, race_control=messages)))
    assert [m["lap"] for m in call(staged, "get_race_control")["messages"]] == [42]
    assert [m["lap"] for m in call(staged, "get_race_control", kind="penalties")["messages"]] == [42]
    assert [m["lap"] for m in call(staged, "get_race_control", kind="flags")["messages"]] == [40]


def test_a_lap_beyond_the_race_is_an_error_result(env):
    assert error(env, "get_running_order", lap=60)["error"] == "unavailable"


# ------------------------------------------------------------------ circuit profile and sector benchmark

def test_the_circuit_profile_uses_the_fastest_clean_lap_and_finds_the_long_straight(env):
    r = call(env, "get_circuit_profile")
    assert r["reference"]["lap_time_s"] == min(c.lap_duration for c in env.ai.classes if c.clean and c.lap_duration)
    assert sum(r["counts"].values()) == len(r["corners"]) > 5  # nine braking zones; no corner map, so "Zone N"
    assert all(c["label"] for c in r["corners"]) and r["counts"]["slow"] > r["counts"]["fast"]
    assert r["longest_straight"]["length_m"] > 1000  # Baku's long run to Turn 1
    assert all(s["length_m"] >= 300 for s in r["straights"])
    assert r["evidence"] == {"lap": r["reference"]["lap"], "driver": r["reference"]["acronym"]}
    assert r["speed_classes"]["medium"] == "120 to 200 km/h"


def test_the_circuit_profile_of_a_driver_uses_that_drivers_fastest_clean_lap(env):
    r = call(env, "get_circuit_profile", driver="VER")
    assert (r["reference"]["acronym"], r["reference"]["lap"], r["reference"]["lap_time_s"]) == ("VER", 30, 107.29)
    assert call(env, "get_circuit_profile", driver="RUS", lap=30)["reference"]["lap"] == 30


def test_a_lap_without_a_driver_is_refused(env):
    assert error(env, "get_circuit_profile", lap=20)["error"] == "unavailable"


def test_the_sector_benchmark_matches_the_sectors_endpoint(env, recorded_race_db):
    from fastapi.testclient import TestClient

    from app.main import create_app
    with TestClient(create_app(recorded_race_db, ai_client=None)) as client:
        endpoint = client.get("/api/sessions/11377/sectors").json()
    r = call(env, "get_sector_benchmark")
    assert r["field_best"] == [{"sector": b["sector"], "time_s": b["time_s"], "acronym": b["acronym"]}
                               for b in endpoint["field_best"]]
    assert r["field_ideal_lap_s"] == round(sum(b["time_s"] for b in r["field_best"]), 3)
    assert r["field_size"] == sum(1 for d in endpoint["drivers"] if any(b is not None for b in d["best"]))


def test_a_chosen_driver_gets_ranks_and_gaps_to_the_field_best(env):
    best = call(env, "get_sector_benchmark")["field_best"][0]
    out = call(env, "get_sector_benchmark", drivers=[best["acronym"], "VER"])
    holder, ver = out["drivers"]
    first = holder["sectors"][0]
    assert (first["sector"], first["best_s"], first["rank"], first["behind_field_best_s"]) == (
        1, best["time_s"], 1, 0.0)
    assert all(s["rank"] >= 1 and s["behind_field_best_s"] >= 0 for s in ver["sectors"])
    assert ver["top_speed_rank"] >= 1 and "leaders" not in out


def test_without_drivers_the_benchmark_lists_the_top_three(env):
    leaders = call(env, "get_sector_benchmark")["leaders"]
    assert set(leaders) == {"sector_1", "sector_2", "sector_3", "top_speed"}
    assert all(len(v) == 3 for v in leaders.values())
    assert [x["best_s"] for x in leaders["sector_1"]] == sorted(x["best_s"] for x in leaders["sector_1"])


def test_the_sector_benchmark_says_top_speed_comes_from_every_lap(env):
    result = call(env, "get_sector_benchmark")
    assert any("every lap" in note for note in result["limitations"])
    assert not any(note == "The top speed is the highest speed-trap reading, at one point of the lap."
                   for note in result["limitations"])


def test_the_whole_field_fits_in_one_benchmark_call(env):
    # A model asked "who had the highest top speed" once paged through the field five drivers at a time and ran out
    # of model calls; one call must cover all 22 cars.
    acronyms = [e.acronym for e in env.ai.roster]
    outcome = execute("get_sector_benchmark", {"drivers": acronyms}, env)
    assert not outcome.is_error, outcome.result
    rows = outcome.result["drivers"]
    assert len(rows) == 22 and min(r["top_speed_rank"] for r in rows if r["top_speed_rank"]) == 1
    assert len(json.dumps(outcome.result)) < 14000  # about 3.5k tokens for the whole field
