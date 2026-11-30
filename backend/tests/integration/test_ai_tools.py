"""The assistant's tools (spec §11.4) on the recorded MVP session. Expected values match the Phase 5 analytics tests:
VER's clean laps are 28-30 (107.370, 107.307, 107.290 s), RUS's fastest clean lap is 30 (106.937 s), the
lap-28 gap is 0.365 s, and the Safety Cars cover laps 31-35 and 36-38."""

import json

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


def test_every_tool_of_the_spec_is_declared_with_a_schema():
    names = {d["name"] for d in declarations()}
    assert names == {"get_lap_times", "compare_drivers", "analyze_lap", "analyze_speed", "analyze_braking",
                     "analyze_throttle", "analyze_rpm", "get_anomalies", "analyze_race_event", "lookup_knowledge"}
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
