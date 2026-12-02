"""Lap-by-lap race progress: points per lap while running, and tyre bars with continuation stints merged."""

from app.analytics.race_progress import progress_points, stint_bars


def st(driver, n, compound, lap_start, lap_end, age):
    return {"driver_number": driver, "stint_number": n, "compound": compound, "lap_start": lap_start,
            "lap_end": lap_end, "tyre_age_at_start": age}


def test_points_stop_when_a_car_retires():
    pts = progress_points({1: [100.0] * 3, 2: [101.0]}, [], {2: "DNF"}, set(), 3)
    assert [p["lap"] for p in pts[1]] == [1, 2, 3] and [p["lap"] for p in pts[2]] == [1]


def test_a_pit_lane_pass_merges_into_one_bar():
    bars = stint_bars([st(63, 1, "MEDIUM", 1, 31, 2), st(63, 2, "SOFT", 32, 36, 0), st(63, 3, "SOFT", 37, 51, 5)])
    assert bars[63] == [{"compound": "MEDIUM", "lap_start": 1, "lap_end": 31, "tyre_age_at_start": 2},
                        {"compound": "SOFT", "lap_start": 32, "lap_end": 51, "tyre_age_at_start": 0}]


def test_a_used_set_fitted_at_a_real_stop_keeps_its_age():
    bars = stint_bars([st(55, 1, "MEDIUM", 1, 20, 0), st(55, 2, "HARD", 21, 40, 1), st(55, 3, "SOFT", 41, 51, 4)])
    assert [b["tyre_age_at_start"] for b in bars[55]] == [0, 1, 4] and len(bars[55]) == 3


def test_progress_follows_only_the_laps_stored():  # a race still being replayed
    pts = progress_points({1: [100.0] * 2, 2: [101.0] * 2}, [], {}, set(), 2)
    assert [p["lap"] for p in pts[2]] == [1, 2]
