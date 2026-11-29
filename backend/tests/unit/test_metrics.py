"""Metrics (spec §9.5) with hand-computable answers."""

import numpy as np
import pytest

from app.analytics.metrics import consistency, full_throttle_share, gear_usage, theil_sen_slope, zone_metrics


def test_degradation_slope_ignores_an_outlier():
    # Pairwise slopes: six of 0.1 s/lap, plus 2.25, 2.967, 4.4, 8.7 from the 109 s outlier: median 0.1.
    assert theil_sen_slope([1, 2, 3, 4, 5], [100.0, 100.1, 100.2, 100.3, 109.0]) == pytest.approx(0.1)


def test_degradation_needs_at_least_three_laps():
    assert theil_sen_slope([1, 2], [100.0, 100.5]) is None


def test_consistency_reports_standard_deviation_and_mad():
    assert consistency([100.0, 101.0, 102.0]) == {"laps": 3, "std_s": 1.0, "mad_s": 1.0}


def test_full_throttle_is_99_percent_or_more():
    # Threshold from the observed distribution: 100 -> 39.5 %, 99 -> 3.8 %, 98 -> 0.15 % of samples.
    throttle = np.array([100] * 6 + [99] + [98] + [0, np.nan])
    assert full_throttle_share(throttle) == pytest.approx(7 / 9)


def test_gear_usage_is_a_share_of_distance():
    gears = np.array([8, 8, 8, 7, 7, 3, np.nan, 3])
    assert gear_usage(gears) == {"3": 2 / 7, "7": 2 / 7, "8": 3 / 7}


def make_lap(onset_index, release_index, min_index, pickup_index, n=60):
    """A 10 m grid lap: brake on [onset, release); speed lowest at min; full throttle again at pickup."""
    grid = np.arange(n) * 10.0
    t = grid / 50.0  # 50 m/s
    brake = np.zeros(n)
    brake[onset_index:release_index] = 100
    speed = np.full(n, 280.0)
    speed[min_index] = 90.0
    throttle = np.full(n, 100.0)
    throttle[onset_index:pickup_index] = 0
    return grid, {"t": t, "speed": speed, "brake": brake, "throttle": throttle, "gear": np.full(n, 4.0)}


def test_zone_metrics_find_onset_duration_minimum_and_pickup():
    grid, lap = make_lap(onset_index=20, release_index=26, min_index=28, pickup_index=33)
    zone = type("Zone", (), {"number": 1, "label": "Zone 1", "start_m": 200.0, "min_m": 280.0})

    m = zone_metrics(grid, lap, zone)

    assert m["onset_m"] == 200.0
    assert m["braking_distance_m"] == 60.0 and m["braking_duration_s"] == pytest.approx(1.2)  # 60 m at 50 m/s
    assert (m["min_speed_kmh"], m["min_speed_m"]) == (90.0, 280.0)
    assert m["throttle_pickup_m"] == 50.0  # full throttle at 330 m, 50 m after the minimum
    assert m["min_gear"] == 4


def test_an_earlier_onset_in_the_other_lap_is_found_near_the_zone():
    grid, lap = make_lap(onset_index=18, release_index=25, min_index=27, pickup_index=31)
    zone = type("Zone", (), {"number": 1, "label": "Zone 1", "start_m": 200.0, "min_m": 280.0})
    assert zone_metrics(grid, lap, zone)["onset_m"] == 180.0
