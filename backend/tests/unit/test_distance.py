"""Distance alignment, braking zones and segment deltas (spec §9.4), on traces with hand-computable answers."""

from datetime import timedelta

import numpy as np
import pytest
from analytics_fixtures import load, ts

from app.analytics.distance import align, braking_zones, build_trace, cumulative_distance, segment_deltas, segments

START = ts("2026-09-26T12:00:00+00:00")


def trace(speed_at, lap_time, brake_at=lambda t: 0, throttle_at=lambda t: 100, step=0.25):
    """Samples every `step` s from functions of time (km/h, brake 0/100, throttle %)."""
    samples = []
    t = step / 2
    while t < lap_time:
        samples.append({"date": START + timedelta(seconds=t), "speed": speed_at(t), "brake": brake_at(t),
                        "throttle": throttle_at(t), "n_gear": 7, "rpm": 11000})
        t += step
    return build_trace(samples, START, lap_time)


def test_constant_speed_integrates_to_speed_times_time():
    lap = trace(lambda t: 180, 100.0)  # 50 m/s
    assert cumulative_distance(lap)[-1] == pytest.approx(5000.0, rel=1e-6)


def test_the_delta_grows_as_the_slower_lap_falls_behind():
    a = trace(lambda t: 180, 100.0)       # 50 m/s over 5000 m
    b = trace(lambda t: 162, 5000 / 45)   # 45 m/s over the same 5000 m

    pair = align(a, b)

    assert pair.reference == "a"
    assert pair.grid[1] - pair.grid[0] == 10.0
    i = int(np.searchsorted(pair.grid, 2500.0))
    assert pair.delta[i] == pytest.approx(2500 / 50 - 2500 / 45, abs=1e-6)  # -5.556 s: A is ahead
    assert pair.delta[-1] == pytest.approx(100.0 - 5000 / 45, abs=1e-6)


def test_after_scaling_the_final_delta_is_the_lap_time_difference():
    a = trace(lambda t: 180, 100.0)  # 5000 m
    b = trace(lambda t: 180, 101.0)  # integrates to 5050 m; rescaled to the reference's 5000 m

    pair = align(a, b)

    assert pair.length == pytest.approx(5000.0, rel=1e-6)
    assert pair.delta[-1] == pytest.approx(-1.0, abs=1e-6)


def braking_lap(brake_window=(10.0, 12.0)):
    """300 km/h; brakes 10-12 s down to 100 km/h; accelerates back to 300 km/h by 20 s."""
    def speed(t):
        if t < 10: return 300.0
        if t < 12: return 300.0 - 100.0 * (t - 10)
        if t < 20: return 100.0 + 25.0 * (t - 12)
        return 300.0
    lo, hi = brake_window
    return trace(speed, 40.0, brake_at=lambda t: 100 if lo <= t < hi else 0,
                 throttle_at=lambda t: 0 if 10 <= t < 13 else 100)


def test_a_braking_zone_starts_at_brake_on_and_ends_at_the_speed_minimum():
    lap = braking_lap()
    pair = align(lap, lap)

    zones = braking_zones(pair.grid, pair.a["speed"], pair.a["brake"])

    assert len(zones) == 1
    # Brake goes on at 10.000 s (833.3 m), but the first sample showing it is at 10.125 s = 843.5 m,
    # so the first grid point with the brake on is 850 m: the sampling resolution the spec warns about.
    assert zones[0].start_m == 850.0
    # True minimum: 100 km/h at 12 s (944.4 m). Samples straddle it (112.5 at 940.8 m, 103.1 at 948.0 m);
    # linear interpolation puts the grid minimum at 950 m, 104.8 km/h.
    assert zones[0].min_m == 950.0
    assert zones[0].min_speed == pytest.approx(104.8, abs=0.1)
    assert zones[0].label == "Zone 1"


def test_zones_closer_than_100_m_are_merged():
    grid = np.arange(0, 2000, 10.0)
    speed = np.full(grid.size, 300.0)
    brake = np.zeros(grid.size)
    brake[50:55] = 100   # onset at 500 m
    speed[50:58] = np.linspace(300, 150, 8)
    brake[62:66] = 100   # onset at 620 m: 40 m after the first minimum at 570 m
    speed[58:70] = np.linspace(160, 120, 12)
    speed[70:] = np.linspace(120, 300, grid.size - 70)

    zones = braking_zones(grid, speed, brake)

    assert len(zones) == 1
    assert zones[0].start_m == 500.0 and zones[0].min_speed == 120.0


def test_a_lift_well_after_the_corner_is_not_the_zones_minimum():
    grid = np.arange(0, 3000, 10.0)
    speed = np.full(grid.size, 300.0)
    brake = np.zeros(grid.size)
    brake[100:105] = 100
    speed[100:110] = np.linspace(300, 120, 10)       # minimum 120 km/h at 1090 m
    speed[110:150] = np.linspace(120, 290, 40)       # accelerates away
    speed[150:160] = 200                             # a lift later on, no brake

    zones = braking_zones(grid, speed, brake)

    assert zones[0].min_m == 1090.0 and zones[0].min_speed == 120.0


def test_placeholder_brake_readings_are_not_braking():
    lap = trace(lambda t: 250, 20.0, brake_at=lambda t: 104 if 5 <= t < 6 else 0)
    pair = align(lap, lap)
    assert braking_zones(pair.grid, pair.a["speed"], pair.a["brake"]) == []


def test_segment_deltas_are_the_change_in_delta_across_each_segment():
    grid = np.arange(0, 2000, 10.0)
    delta = np.interp(grid, [0, 1000, 1100, 2000], [0.0, 0.0, 0.3, 0.3])  # all of A's loss is in 1000-1100 m
    zone = type("Zone", (), {"number": 1, "label": "Zone 1", "start_m": 1000.0, "min_m": 1100.0})

    parts = segment_deltas(grid, delta, segments([zone], 1990.0))

    assert [(p["label"], round(p["time_delta_s"], 3)) for p in parts] == [
        ("Start to Zone 1", 0.0), ("Zone 1", 0.3), ("Zone 1 to finish", 0.0)]


# ------------------------------------------------------------------ real fixture laps (checked by hand against official data)

def fixture_lap(driver, lap_number):
    lap = next(r for r in load(11377, "laps.json") if r["driver_number"] == driver and r["lap_number"] == lap_number)
    samples = [{**r, "date": ts(r["date"])} for r in load(11377, f"car_data_{driver}.json")]
    return build_trace(samples, ts(lap["date_start"]), lap["lap_duration"])


def test_verstappens_lap_28_integrates_to_bakus_official_length():
    # Baku City Circuit is 6,003 m (Formula 1 circuit data). Integrated speed is approximate: within 2 %.
    assert cumulative_distance(fixture_lap(3, 28))[-1] == pytest.approx(6003, rel=0.02)


def test_verstappen_vs_russell_on_lap_28_ends_at_their_official_gap():
    # laps.json: VER 107.370 s, RUS 107.005 s. Delta = t_VER - t_RUS = +0.365 s at the line; RUS is the reference.
    pair = align(fixture_lap(3, 28), fixture_lap(63, 28))
    assert pair.reference == "b"
    assert pair.delta[-1] == pytest.approx(0.365, abs=1e-6)
    assert 15 < pair.resolution_m < 30
