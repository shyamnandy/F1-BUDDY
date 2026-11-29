"""Driver comparison and race-event analysis (spec §9.6, §9.7).

Expected values were read off laps.json, stints.json, weather.json and pit.json by hand (see comments).
"""

import pytest
from analytics_fixtures import load, ts

from app.analytics.comparison import LapInput, compare, lap_conditions, select_laps
from app.analytics.laps import Completeness, LapClass, LapRow, classify_laps, lap_windows
from app.analytics.race_events import race_events
from app.analytics.race_periods import derive_race_periods

FULL = Completeness(400, 3.7, 0.5, True)


def laps_of(driver):
    return {r["lap_number"]: r for r in load(11377, "laps.json") if r["driver_number"] == driver}


def baku_classes(drivers=(3, 63)):
    rows = [LapRow(r["driver_number"], r["lap_number"], ts(r["date_start"]), r["lap_duration"], r["is_pit_out_lap"])
            for r in load(11377, "laps.json") if r["driver_number"] in drivers]
    periods = derive_race_periods(load(11377, "race_control.json"), 2026)
    pits = {(p["driver_number"], p["lap_number"]) for p in load(11377, "pit.json")}
    return rows, periods, classify_laps(rows, pits, periods, {k: FULL for k in lap_windows(rows)})


def lap_input(driver, acronym, lap_number, classes):
    lap = laps_of(driver)[lap_number]
    samples = [{**r, "date": ts(r["date"])} for r in load(11377, f"car_data_{driver}.json")]
    conditions = lap_conditions(lap_number, ts(lap["date_start"]),
                                [s for s in load(11377, "stints.json") if s["driver_number"] == driver],
                                load(11377, "weather.json"))
    classification = next(c for c in classes if c.driver_number == driver and c.lap_number == lap_number)
    return LapInput(driver, acronym, {**lap, "date_start": ts(lap["date_start"])}, samples, classification, conditions)


@pytest.fixture(scope="module")
def ver_vs_rus_lap_28():
    _, periods, classes = baku_classes()
    return compare(lap_input(3, "VER", 28, classes), lap_input(63, "RUS", 28, classes), "same lap number", periods)


def test_lap_and_sector_deltas(ver_vs_rus_lap_28):
    result = ver_vs_rus_lap_28
    # VER 107.370 vs RUS 107.005; sectors 38.113/44.007/25.250 vs 37.837/43.786/25.382.
    assert result["lap_delta_s"] == 0.365
    assert result["sector_deltas_s"] == [0.276, 0.221, -0.132]
    assert result["laps"]["reference"] == "b"


def test_segment_deltas_add_up_to_the_lap_delta(ver_vs_rus_lap_28):
    assert sum(s["time_delta_s"] for s in ver_vs_rus_lap_28["segments"]) == pytest.approx(0.365, abs=1e-6)


def test_biggest_losses_and_gains_are_ranked(ver_vs_rus_lap_28):
    losses, gains = ver_vs_rus_lap_28["biggest_losses"], ver_vs_rus_lap_28["biggest_gains"]
    assert losses and all(s["time_delta_s"] > 0 for s in losses)
    assert [s["time_delta_s"] for s in losses] == sorted((s["time_delta_s"] for s in losses), reverse=True)
    assert all(s["time_delta_s"] < 0 for s in gains)


def test_both_drivers_are_measured_in_the_reference_zones(ver_vs_rus_lap_28):
    zones = ver_vs_rus_lap_28["zones"]
    assert len(zones) >= 6  # Baku: many heavy stops (20 corners)
    with_both = [z for z in zones if z["a"]["onset_m"] is not None and z["b"]["onset_m"] is not None]
    assert len(with_both) >= 0.8 * len(zones)
    assert all(set(z["deltas"]) == {"onset_m", "braking_duration_s", "min_speed_kmh", "throttle_pickup_m"} for z in zones)


def test_conditions_come_from_stints_and_weather(ver_vs_rus_lap_28):
    laps = ver_vs_rus_lap_28["laps"]
    # VER: medium from lap 1, new -> 27 laps old on lap 28. RUS: medium from lap 1, 2 laps old -> 29.
    # Last weather reading before either lap started: 11:51:59, 43.6 degC.
    assert laps["a"]["conditions"] == {"compound": "MEDIUM", "tyre_age_laps": 27, "track_temperature_c": 43.6}
    assert laps["b"]["conditions"] == {"compound": "MEDIUM", "tyre_age_laps": 29, "track_temperature_c": 43.6}


def test_limitations_always_include_the_data_caveats(ver_vs_rus_lap_28):
    text = " ".join(ver_vs_rus_lap_28["limitations"]).lower()
    for caveat in ("3.7 hz", "brake is on/off", "fuel", "integrated speed", "traffic"):
        assert caveat in text
    assert "compound" not in text  # same compound, tyre ages 2 laps apart: no tyre caveat


def test_the_trace_fits_a_chart(ver_vs_rus_lap_28):
    trace = ver_vs_rus_lap_28["trace"]
    assert 0 < len(trace["distance_m"]) <= 2000
    assert {len(v) for v in trace.values()} == {len(trace["distance_m"])}


# ------------------------------------------------------------------ lap selection

def cls(lap, duration, clean=True):
    return LapClass(3, lap, duration, clean, [] if clean else ["race_period:SC"])


def test_fastest_clean_ignores_a_faster_lap_that_is_not_clean():
    a = [cls(2, 100.0), cls(3, 99.0, clean=False), cls(4, 99.5)]
    b = [cls(2, 101.0), cls(3, 100.2)]
    assert select_laps(a, b, "fastest_clean", None)[:2] == (4, 3)


def test_same_lap_compares_that_lap_for_both():
    a, b = [cls(10, 100.0), cls(11, 99.0)], [cls(10, 101.0), cls(11, 100.0)]
    assert select_laps(a, b, "same_lap", "11")[:2] == (11, 11)


def test_median_clean_picks_the_lap_closest_to_each_drivers_median_in_the_range():
    a = [cls(2, 100.0), cls(3, 101.0), cls(4, 102.0), cls(5, 99.0), cls(9, 90.0)]  # lap 9 outside 2-5
    b = [cls(2, 103.0), cls(3, 100.5), cls(4, 101.0)]
    assert select_laps(a, b, "median_clean", "2-5")[:2] == (2, 4)  # medians 100.5 (tie -> earlier lap) and 101.0


@pytest.mark.parametrize(("mode", "laps"), [("same_lap", None), ("same_lap", "abc"), ("median_clean", "5"),
                                            ("fastest_clean", None)])
def test_impossible_selections_explain_themselves(mode, laps):
    a = [cls(2, 100.0, clean=False)]
    with pytest.raises(ValueError):
        select_laps(a, a, mode, laps)


# ------------------------------------------------------------------ race events

def test_pace_before_and_after_each_safety_car():
    rows, periods, classes = baku_classes()
    events = race_events(periods, classes, lap_windows(rows), load(11377, "pit.json"))

    assert [e["period_type"] for e in events] == ["SC", "SC"]
    second = {d["driver_number"]: d for d in events[1]["drivers"]}
    # Before SC 2: laps 31-38 are not clean, so laps 28-30. After: lap 39 is the restart lap, so laps 40-42.
    assert second[3]["laps_before"] == [28, 29, 30] and second[3]["laps_after"] == [40, 41, 42]
    assert (second[3]["median_before_s"], second[3]["median_after_s"]) == (107.307, 105.784)
    assert (second[63]["median_before_s"], second[63]["median_after_s"]) == (106.991, 105.62)
    assert second[3]["change_s"] == -1.523
    assert "tyres" in events[0]["note"]


def test_pit_activity_during_each_safety_car():
    rows, periods, classes = baku_classes()
    events = race_events(periods, classes, lap_windows(rows), load(11377, "pit.json"))
    # pit.json: 18 stops on laps 30-32 during SC 1; 16 rows on lap 36 during SC 2 (15 pit-lane passes, 1 real stop).
    assert len(events[0]["pit_stops"]) == 18
    assert len(events[1]["pit_stops"]) == 16
    assert sum(1 for p in events[1]["pit_stops"] if p["is_stop"]) == 1
