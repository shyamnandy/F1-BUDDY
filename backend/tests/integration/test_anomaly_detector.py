"""Anomaly detection (spec §10) end to end, on a synthetic race with known changes (see synthetic_race.py)."""

import uuid
from datetime import timedelta

import pytest
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.anomaly_detection import detector
from app.anomaly_detection.detector import RunActive, execute_run, start_run
from synthetic_race import SESSION

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def race(synthetic_race_db):
    url, laps = synthetic_race_db
    with ConnectionPool(url, min_size=1, max_size=3, open=True) as pool:
        yield pool, laps


def query(pool, text, params=()):
    with pool.connection() as conn:
        return conn.cursor(row_factory=dict_row).execute(text, params).fetchall()


def anomalies(pool, run_id=None):
    if run_id is None:
        return query(pool, "SELECT * FROM anomalies WHERE session_key = %s ORDER BY anomaly_id", (SESSION,))
    return query(pool, "SELECT * FROM anomalies WHERE detection_run_id = %s ORDER BY anomaly_id", (run_id,))


@pytest.fixture(scope="module")
def detected(race):
    pool, _ = race
    run_id = start_run(pool, SESSION)
    outcome = execute_run(pool, run_id, SESSION)
    return run_id, outcome, anomalies(pool, run_id)


def laps_with(rows, driver, anomaly_type):
    return {r["lap_number"] for r in rows if r["driver_number"] == driver and r["anomaly_type"] == anomaly_type}


def one(rows, driver, anomaly_type, lap):
    found = [r for r in rows if (r["driver_number"], r["anomaly_type"], r["lap_number"]) == (driver, anomaly_type, lap)]
    assert len(found) == 1, found
    return found[0]


# ------------------------------------------------------------------ what is found

def test_each_injected_change_is_found_on_its_lap(detected):
    _, outcome, rows = detected
    assert outcome.status == "COMPLETED"
    assert laps_with(rows, 1, "braking_onset_shift") == {5}
    assert laps_with(rows, 1, "rpm_per_gear") == {9}
    assert laps_with(rows, 1, "throttle_irregularity") == {8}
    # A slower stretch also costs lap time; braking 60 m early slows the car into Zone 1 as well.
    assert {7, 10} <= laps_with(rows, 1, "speed_deficit") <= {5, 7, 10}
    assert {10} <= laps_with(rows, 1, "lap_time_outlier") <= {5, 7, 10}


def test_unchanged_laps_placeholders_and_excluded_laps_give_no_anomalies(detected):
    _, _, rows = detected
    assert [r for r in rows if r["driver_number"] == 1 and r["lap_number"] in (2, 3, 4, 6)] == []
    assert [r for r in rows if r["driver_number"] == 2] == []  # its slow in- and out-laps are excluded
    assert [r for r in rows if r["driver_number"] == 3] == []


def test_the_run_records_what_it_covered(race, detected):
    pool, _ = race
    run_id, outcome, rows = detected
    [run] = query(pool, "SELECT * FROM anomaly_runs WHERE detection_run_id = %s", (run_id,))
    assert (run["status"], run["method_version"], run["error"]) == ("COMPLETED", "1.0", None)
    assert run["finished_at"] >= run["started_at"]
    summary = run["summary"]
    assert summary == outcome.summary
    assert summary["drivers_analysed"] == 2 and summary["laps_analysed"] == 9 + 7
    assert summary["skipped"] == [{"driver_number": 3, "acronym": "TRE",
                                   "reason": "4 clean laps; a baseline needs at least 5"}]
    assert summary["anomalies"] == len(rows) == sum(summary["by_type"].values()) == sum(summary["by_severity"].values())


# ------------------------------------------------------------------ what each anomaly carries

def test_a_speed_deficit_has_its_distance_and_time_range_and_the_baseline_segment(race, detected):
    _, laps = race
    _, _, rows = detected
    a = one(rows, 1, "speed_deficit", 7)
    assert 290 <= a["start_distance_m"] <= 330 and 670 <= a["end_distance_m"] <= 710
    assert a["observed_value"] < a["baseline_value"] - 40
    lap_start, duration = laps[(1, 7)]
    assert lap_start < a["start_date"] < a["end_date"] < lap_start + timedelta(seconds=duration)
    assert (a["method_version"], a["context"]["baseline_laps"]) == ("1.0", 9)
    assert a["context"]["conditions"] == {"compound": "MEDIUM", "tyre_age_laps": 8, "track_temperature_c": 40.0}
    segment = a["context"]["segment"]
    assert len(segment["distance_m"]) == len(segment["observed_kmh"]) == len(segment["baseline_kmh"]) > 40
    assert segment["distance_m"][0] < a["start_distance_m"] and segment["distance_m"][-1] > a["end_distance_m"]
    assert a["explanation"].startswith("Unusual") and "ONE" in a["explanation"] and "lap 7" in a["explanation"]


def test_a_braking_onset_shift_names_its_zone(detected):
    _, _, rows = detected
    a = one(rows, 1, "braking_onset_shift", 5)
    assert a["context"]["zone"] == "Zone 1" and a["context"]["detail"]["direction"] == "earlier"
    assert 40 <= a["context"]["detail"]["shift_m"] <= 80
    assert a["observed_value"] < a["baseline_value"] and a["context"]["resolution_m"] < 40
    assert a["start_distance_m"] == a["observed_value"] and a["end_distance_m"] == a["baseline_value"]


def test_an_rpm_anomaly_has_its_gear_samples_and_time(race, detected):
    _, laps = race
    _, _, rows = detected
    a = one(rows, 1, "rpm_per_gear", 9)
    assert a["observed_value"] == 7000 and a["robust_z"] < -5
    assert a["context"]["detail"] == {"gear": 8, "samples": 5}
    lap_start, _ = laps[(1, 9)]
    assert lap_start < a["start_date"] < a["end_date"] and 480 <= a["start_distance_m"] <= 530


def test_lap_level_anomalies_span_their_lap(race, detected):
    _, laps = race
    _, _, rows = detected
    throttle = one(rows, 1, "throttle_irregularity", 8)
    assert (throttle["observed_value"], throttle["baseline_value"], throttle["robust_z"]) == (5, 0, 5.0)
    slow = one(rows, 1, "lap_time_outlier", 10)
    lap_start, duration = laps[(1, 10)]
    assert slow["observed_value"] == duration and slow["robust_z"] > 8 and slow["severity"] == "high"
    assert (slow["start_date"], slow["end_date"]) == (lap_start, lap_start + timedelta(seconds=duration))
    assert slow["start_distance_m"] is None


def test_anomalies_name_the_race_situation_of_their_lap(detected):
    _, _, rows = detected
    final = [r for r in rows if r["driver_number"] == 1 and r["lap_number"] == 10]
    assert final and all(r["context"]["race_situation"] == ["the driver's final lap"] for r in final)
    assert all(r["explanation"].endswith(" It was the driver's final lap.") for r in final)
    assert all(r["context"]["race_situation"] == [] for r in rows if r["lap_number"] == 7)


# ------------------------------------------------------------------ the run lifecycle

def test_a_new_run_replaces_the_previous_results(race, detected):
    pool, _ = race
    first_id, _, first_rows = detected
    second_id = start_run(pool, SESSION)
    assert execute_run(pool, second_id, SESSION).status == "COMPLETED"
    now = anomalies(pool)
    assert {r["detection_run_id"] for r in now} == {second_id}
    assert sorted(r["anomaly_id"] for r in now) == sorted(r["anomaly_id"] for r in first_rows)  # stable ids
    assert query(pool, "SELECT status FROM anomaly_runs WHERE detection_run_id = %s", (first_id,)) == [
        {"status": "COMPLETED"}]


def test_a_failed_run_is_recorded_and_keeps_the_previous_results(race, monkeypatch):
    pool, _ = race
    before = anomalies(pool)

    def broken(*args, **kwargs):
        raise RuntimeError("synthetic failure")

    monkeypatch.setattr(detector, "detect_driver", broken)
    run_id = start_run(pool, SESSION)
    outcome = execute_run(pool, run_id, SESSION)
    assert outcome.status == "FAILED" and "synthetic failure" in outcome.error
    [run] = query(pool, "SELECT status, error, finished_at FROM anomaly_runs WHERE detection_run_id = %s", (run_id,))
    assert run["status"] == "FAILED" and "synthetic failure" in run["error"] and run["finished_at"] is not None
    assert anomalies(pool) == before


def test_only_one_run_at_a_time_per_session(race):
    pool, _ = race
    run_id = start_run(pool, SESSION)
    with pytest.raises(RunActive):
        start_run(pool, SESSION)
    assert execute_run(pool, run_id, SESSION).status == "COMPLETED"
    execute_run(pool, start_run(pool, SESSION), SESSION)  # free again once it finishes


def test_a_run_still_running_after_30_minutes_counts_as_interrupted(race):
    pool, _ = race
    stale = uuid.uuid4()
    with pool.connection() as conn:
        conn.execute("INSERT INTO anomaly_runs (detection_run_id, session_key, method_version, status, started_at) "
                     "VALUES (%s, %s, '1.0', 'RUNNING', now() - interval '31 minutes')", (stale, SESSION))
    run_id = start_run(pool, SESSION)
    [old] = query(pool, "SELECT status, error FROM anomaly_runs WHERE detection_run_id = %s", (stale,))
    assert old["status"] == "FAILED" and "interrupted" in old["error"]
    assert execute_run(pool, run_id, SESSION).status == "COMPLETED"


def test_an_unknown_session_is_refused(race):
    pool, _ = race
    with pytest.raises(LookupError):
        start_run(pool, 424242)
