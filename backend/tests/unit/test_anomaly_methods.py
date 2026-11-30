"""Anomaly detection methods (spec §10), on data with hand-computable answers."""

import numpy as np
import pytest

from app.anomaly_detection.methods import (Finding, braking_onset_shifts, braking_samples, explain, lap_time_outliers,
                                           lift_events, robust_scale, rpm_per_gear, severity, speed_deficits,
                                           throttle_irregularity)


# ------------------------------------------------------------------ robust z and severity

def test_robust_z_uses_the_median_absolute_deviation():
    # Median 100.15; absolute deviations 0.35 0.15 0.05 0.05 0.25 3.85 -> MAD 0.2.
    # z(104.0) = 0.6745 x 3.85 / 0.2 = 12.98.
    median, scale = robust_scale(np.array([99.8, 100.0, 100.1, 100.2, 100.4, 104.0]))
    assert median == pytest.approx(100.15)
    assert (104.0 - median) / scale == pytest.approx(12.98, abs=0.01)


def test_when_mad_is_zero_the_mean_absolute_deviation_is_used():
    # Deviations 0 0 0 0 0 0 10: MAD 0, mean 10/7 -> scale 1.253314 x 10 / 7 = 1.790449.
    median, scale = robust_scale(np.array([400.0] * 6 + [410.0]))
    assert (median, round(scale, 4)) == (400.0, 1.7904)


def test_identical_values_have_no_scale():
    assert robust_scale(np.array([5.0, 5.0, 5.0]))[1] is None


@pytest.mark.parametrize(("z", "band"), [(3.6, "low"), (4.99, "low"), (5.0, "medium"), (8.0, "medium"), (8.01, "high"),
                                         (-9.0, "high")])
def test_severity_bands_follow_the_spec(z, band):
    assert severity(z) == band


# ------------------------------------------------------------------ lap time

def test_an_unusually_slow_clean_lap_is_found():
    laps = list(zip(range(10, 16), [99.8, 100.0, 100.1, 100.2, 100.4, 104.0]))
    found = lap_time_outliers(laps)
    assert [(f.lap_number, f.observed, f.baseline, round(f.robust_z, 2), f.severity) for f in found] == [
        (15, 104.0, 100.15, 12.98, "high")]


def test_too_few_clean_laps_give_no_baseline():
    assert lap_time_outliers([(1, 100.0), (2, 100.1), (3, 130.0), (4, 100.0)]) == []


# ------------------------------------------------------------------ speed deficit

GRID = np.arange(0, 2000, 10.0)


def profiles_with_dip(dip_start, dip_end, drop=20.0, laps=10):
    """Lap n runs at 200 + (n % 3 - 1) km/h; the last lap is `drop` slower between dip_start and dip_end."""
    profiles = {n: np.full(GRID.size, 200.0 + (n % 3 - 1)) for n in range(1, laps + 1)}
    dip = (GRID >= dip_start) & (GRID < dip_end)
    profiles[laps] = profiles[laps].copy()
    profiles[laps][dip] -= drop
    return profiles


def test_a_long_speed_deficit_is_found_with_its_distance_range():
    found = speed_deficits(GRID, profiles_with_dip(500, 700))
    assert len(found) == 1
    f = found[0]
    assert (f.lap_number, f.start_m, f.end_m) == (10, 500.0, 690.0)
    assert f.detail["avg_deficit_kmh"] == pytest.approx(20.0, abs=1.0)


def test_a_deficit_shorter_than_100_m_is_ignored():
    assert speed_deficits(GRID, profiles_with_dip(500, 550)) == []


def test_a_deficit_running_to_the_end_of_the_lap_is_measured_to_the_lap_length():
    grid = np.append(np.arange(0, 2000, 10.0), 2003.0)  # align() grids end at the lap length
    profiles = {n: np.full(grid.size, 200.0 + (n % 3 - 1)) for n in range(1, 11)}
    profiles[10] = profiles[10].copy()
    profiles[10][grid >= 1850] -= 20.0
    [f] = speed_deficits(grid, profiles)
    assert (f.start_m, f.end_m, f.detail["length_m"]) == (1850.0, 2003.0, 153.0)


def test_identical_laps_do_not_make_a_small_deficit_infinite():
    # Every lap at exactly 200 km/h: MAD 0, floored to 1 km/h -> z(3 km/h) = 0.6745 x 3 = 2.0, below 3.5.
    profiles = {n: np.full(GRID.size, 200.0) for n in range(1, 11)}
    profiles[10] = profiles[10].copy()
    profiles[10][(GRID >= 500) & (GRID < 700)] -= 3.0
    assert speed_deficits(GRID, profiles) == []


# ------------------------------------------------------------------ braking onset

def test_braking_much_earlier_than_usual_is_found():
    # Median 400; deviations 0 2 2 1 1 0 40 -> MAD 1; z(360) = 0.6745 x -40 / 1 = -26.98; shift 40 m > 22 m.
    onsets = {"Turn 7": dict(zip(range(1, 8), [400.0, 402.0, 398.0, 401.0, 399.0, 400.0, 360.0]))}
    found = braking_onset_shifts(onsets, resolution_m=22.0)
    assert [(f.lap_number, f.observed, f.baseline, f.detail["direction"], f.detail["shift_m"]) for f in found] == [
        (7, 360.0, 400.0, "earlier", 40.0)]


def test_a_shift_within_the_sampling_resolution_is_not_reported():
    # z = 10 / 1.7904 = 5.6 (above 3.5), but 10 m is less than the 22 m resolution.
    onsets = {"Zone 2": dict(zip(range(1, 8), [400.0] * 6 + [410.0]))}
    assert braking_onset_shifts(onsets, resolution_m=22.0) == []


# ------------------------------------------------------------------ RPM per gear

def rpm_laps(spike_samples, braking=False):
    rng = np.random.default_rng(7)
    laps = {}
    for n in range(1, 8):
        t = np.arange(0, 60, 0.25)
        gear = np.full(t.size, 7.0)
        rpm = 11000 + rng.normal(0, 150, t.size)
        laps[n] = (t, gear, rpm, np.zeros(t.size, dtype=bool))
    t, gear, rpm, under_braking = laps[7]
    rpm[100:100 + spike_samples] = 13500  # 2,500 rpm above the usual ~11,000 in 7th
    if braking:
        under_braking[100:100 + spike_samples] = True
    return laps


def test_rpm_far_outside_the_gears_usual_range_for_three_samples_is_found():
    found = rpm_per_gear(rpm_laps(4))
    assert [(f.lap_number, f.detail["gear"], f.detail["samples"], f.observed) for f in found] == [(7, 7, 4, 13500.0)]
    assert found[0].robust_z > 5 and found[0].start_s == 25.0


def test_two_odd_rpm_samples_are_not_enough():
    assert rpm_per_gear(rpm_laps(2)) == []


def test_braking_means_the_brake_is_on_or_the_car_slows_faster_than_60_kmh_a_second():
    t = np.arange(0, 2.0, 0.25)
    speed = np.array([300, 296, 292, 270, 245, 220, 216, 212], dtype=float)  # -16, then -88 to -100 km/h/s
    brake = np.array([0, 0, 0, 0, 0, 0, 100, np.nan])
    assert braking_samples(t, speed, brake).tolist() == [False, False, False, True, True, True, True, False]


def test_rpm_under_braking_is_ignored_because_the_gear_reading_lags_the_downshifts():
    # OpenF1's n_gear can read 8 for ~2 s of braking while RPM follows the lower gears (verification notes §3).
    assert rpm_per_gear(rpm_laps(4, braking=True)) == []


# ------------------------------------------------------------------ throttle

def test_lift_and_reapply_events_are_counted_outside_braking_zones():
    grid = np.arange(0, 1000, 10.0)
    throttle = np.full(grid.size, 100.0)
    brake = np.zeros(grid.size)
    throttle[20:23] = 60          # lift at 200 m, back to full: counts
    throttle[40:45] = 0           # lift then brake at 420 m: braking, not a lift-and-reapply
    brake[42:45] = 100
    throttle[70:72] = 50          # lift at 700 m, but inside a braking zone: doesn't count
    zone = type("Zone", (), {"start_m": 690.0, "min_m": 740.0})
    assert lift_events(grid, throttle, brake, [zone]) == 1


@pytest.mark.parametrize("counts", [[0] * 41 + [1], [0] * 20 + [2], [0] * 10 + [3]])
def test_a_few_extra_lifts_are_not_irregular_when_the_driver_never_lifts(counts):
    # MAD 0 and a tiny mean deviation would give z 33 for one lift; the scale is floored at one event.
    assert throttle_irregularity(dict(enumerate(counts, start=1))) == []


def test_four_extra_lifts_are_irregular():
    found = throttle_irregularity(dict(enumerate([0] * 10 + [4], start=1)))
    assert [(f.lap_number, f.observed, f.robust_z) for f in found] == [(11, 4.0, 4.0)]


def test_many_more_lifts_than_usual_is_found():
    # Counts 1 1 2 1 1 1 6: MAD 0, mean deviation 6/7 -> scale 1.0743; z(6) = 5 / 1.0743 = 4.65.
    found = throttle_irregularity(dict(zip(range(1, 8), [1, 1, 2, 1, 1, 1, 6])))
    assert [(f.lap_number, f.observed, f.baseline, round(f.robust_z, 2)) for f in found] == [(7, 6.0, 1.0, 4.65)]


# ------------------------------------------------------------------ explanations

@pytest.mark.parametrize("finding", [
    Finding("lap_time_outlier", 3, 23, 109.8, 107.4, 6.2),
    Finding("speed_deficit", 3, 23, 180.0, 194.2, 7.1, start_m=2410.0, end_m=2590.0, detail={"avg_deficit_kmh": 14.2}),
    Finding("braking_onset_shift", 3, 23, 2368.0, 2410.0, -5.3, detail={"zone": "Turn 7", "shift_m": 42.0, "direction": "earlier"}),
    Finding("rpm_per_gear", 3, 23, 12950.0, 11800.0, 6.0, detail={"gear": 7, "samples": 4}),
    Finding("throttle_irregularity", 3, 23, 5.0, 1.0, 4.7, detail={"events": 5}),
])
def test_explanations_describe_unusual_patterns_never_faults(finding):
    text = explain(finding, "VER")
    assert "unusual" in text.lower() and "VER" in text and "lap 23" in text
    assert not any(word in text.lower() for word in ("fault", "failure", "broken", "damage"))


def test_an_explanation_names_the_race_situation_of_its_lap():
    finding = Finding("lap_time_outlier", 3, 39, 109.8, 107.4, 6.2)
    assert explain(finding, "VER", ["the first lap after the Safety Car (laps 36-38)"]).endswith(
        " It was the first lap after the Safety Car (laps 36-38).")
    assert explain(finding, "VER").endswith(")."), "no situation, no extra sentence"
