"""A synthetic race with known anomalies, for the anomaly detector's integration tests.

Track: 3,000 m with two braking zones (Zone 1 from about 1,000 m, Zone 2 from about 1,800 m) and no turn
numbers. Car data is sampled every 0.27 s (3.7 Hz, like OpenF1's) on one clock for the whole race, with
integer speeds, braking points jittered by up to 4 m and RPM noise (seeded). Each lap also has a speed offset
of -1.2 to +1.2 km/h, evenly spread over the laps rather than random, so that the unchanged laps are
unremarkable by construction (random offsets can cluster and make one unchanged lap a genuine outlier).
Under braking the gear reading stays at 8 while RPM falls with speed, as OpenF1's gear reading lags the
downshifts (verification notes §3): normal behaviour, which must not be flagged.

Driver 1 (ONE): laps 2-10 are clean (lap 1 never is). Injected changes:
  lap 3   placeholders: throttle and brake 104 for 3 samples, n_gear 9 for 2 (missing data, not anomalies)
  lap 5   brakes for Zone 1 at 940 m instead of 1,000 m
  lap 7   60 km/h slower from 300 m to 700 m (ramps over 300-350 and 650-700 m), at full throttle
  lap 8   five throttle lifts to 50 % on the last straight (every 150 m from 2,200 m), no braking
  lap 9   RPM 7,000 in 8th gear for the 5 samples from 500 m
  lap 10  10 % slower everywhere
  Laps 2, 4 and 6 are unchanged.
Driver 2 (TWO): no changes, except a slow in-lap (lap 4, pit stop) and out-lap (lap 5), which are excluded.
Driver 3 (TRE): 5 laps, so 4 clean ones, too few for a baseline.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import numpy as np

from events_factory import event, messages

SESSION, MEETING = 990001, 990000
START = datetime(2026, 9, 26, 12, 0, tzinfo=UTC)
TRACK_M = 3000.0
INTERVAL_S = 0.27
LAPS = {1: 10, 2: 10, 3: 5}
ACRONYMS = {1: "ONE", 2: "TWO", 3: "TRE"}
STEP_M = 0.5


def _trapezoid(d: np.ndarray, a: float, b: float, c: float, e: float, depth: float) -> np.ndarray:
    """0 before a, ramps to depth by b, holds to c, back to 0 by e."""
    return depth * np.interp(d, [a, b, c, e], [0.0, 1.0, 1.0, 0.0], left=0.0, right=0.0)


def _lap_shape(driver: int, lap: int, rng: np.random.Generator):
    j1, j2 = rng.uniform(-4, 4, 2)
    zone_1 = 940.0 if (driver, lap) == (1, 5) else 1000.0 + j1
    zone_2 = 1800.0 + j2
    knots_d = [0, 900, zone_1, 1100, 1150, 1200, zone_2, 1880, 1915, 1950, TRACK_M]
    knots_v = [250, 300, 300, 100, 95, 100, 290, 140, 135, 140, 250]
    offset = ((lap * 3) % 7 - 3) * 0.4

    def speed(d: np.ndarray) -> np.ndarray:
        v = np.interp(d, knots_d, knots_v) + offset
        if (driver, lap) == (1, 7):
            v = v - _trapezoid(d, 300, 350, 650, 700, 60.0)
        if (driver, lap) == (1, 10):
            v = v * 0.9
        if (driver, lap) == (2, 4):
            v = v - _trapezoid(d, 2600, 2650, TRACK_M, TRACK_M + 1, 80.0)
        if (driver, lap) == (2, 5):
            v = v - _trapezoid(d, -1, 0, 550, 600, 80.0)
        return v

    def brake(d: float) -> int:
        return 100 if zone_1 <= d < 1100 or zone_2 <= d < 1880 else 0

    def throttle(d: float) -> int:
        if brake(d):
            return 0
        if (driver, lap) == (1, 8) and any(x <= d < x + 30 for x in (2200, 2350, 2500, 2650, 2800)):
            return 50
        if 1100 <= d < 1200:
            return 40
        if 1880 <= d < 1950:
            return 50
        return 100

    return speed, brake, throttle


def _gear_and_rpm(v: float, rng: np.random.Generator) -> tuple[int, int]:
    gear = int(min(8, max(1, v // 37.5 + 1)))
    within = min(1.0, (v - 37.5 * (gear - 1)) / 37.5)
    return gear, int(round(10200 + 1600 * within + rng.normal(0, 60)))


def _lap(driver: int, lap: int, lap_start: datetime, rng: np.random.Generator) -> tuple[float, list[dict]]:
    speed, brake, throttle = _lap_shape(driver, lap, rng)
    d = np.arange(0.0, TRACK_M + STEP_M, STEP_M)
    v = speed(d)
    t = np.concatenate([[0.0], np.cumsum(STEP_M / ((v[1:] + v[:-1]) / 2 / 3.6))])  # seconds to reach each d
    lap_time = round(float(t[-1]), 3)
    first = int(np.ceil((lap_start - START).total_seconds() / INTERVAL_S - 1e-9))
    rows, placeholders, low_rpm = [], 0, 0
    k = first
    while (when := START + timedelta(seconds=k * INTERVAL_S)) < lap_start + timedelta(seconds=lap_time):
        at = float(np.interp((when - lap_start).total_seconds(), t, d))
        kmh = float(np.interp(at, d, v))
        gear, rpm = _gear_and_rpm(kmh, rng)
        if brake(at):
            gear, rpm = 8, int(round(39.3 * kmh))  # the reading lags: still "8th" at 8th-gear RPM for this speed
        row = {"session_key": SESSION, "meeting_key": MEETING, "driver_number": driver, "date": when.isoformat(),
               "speed": int(round(kmh)), "rpm": rpm, "throttle": throttle(at), "brake": brake(at), "n_gear": gear,
               "drs": None}
        if (driver, lap) == (1, 3) and at >= 400 and placeholders < 5:
            if placeholders < 3:
                row.update(throttle=104, brake=104)
            else:
                row.update(n_gear=9)
            placeholders += 1
        if (driver, lap) == (1, 9) and at >= 500 and low_rpm < 5:
            row.update(rpm=7000)
            low_rpm += 1
        rows.append(row)
        k += 1
    return lap_time, rows


def race() -> tuple[list[dict], list[dict], dict[tuple[int, int], tuple[datetime, float]]]:
    """(reference records as (event_type, record) events, car_data events, {(driver, lap): (start, duration)})."""
    rng = np.random.default_rng(2026)
    base = {"session_key": SESSION, "meeting_key": MEETING}
    reference = [event("session", {**base, "session_name": "Race", "session_type": "Race",
                                   "date_start": START.isoformat(), "date_end": (START + timedelta(hours=1)).isoformat(),
                                   "year": 2026, "location": "Synthetic", "country_name": "Nowhere", "circuit_key": None,
                                   "circuit_short_name": "Synthetic", "gmt_offset": "00:00:00"}),
                 event("weather", {**base, "date": (START - timedelta(minutes=1)).isoformat(), "air_temperature": 25.0,
                                   "track_temperature": 40.0, "humidity": 50.0, "pressure": 1013.0, "rainfall": 0,
                                   "wind_direction": 90, "wind_speed": 1.0})]
    car, laps = [], {}
    for driver, count in LAPS.items():
        reference.append(event("driver", {**base, "driver_number": driver, "name_acronym": ACRONYMS[driver],
                                          "full_name": f"Driver {ACRONYMS[driver].title()}", "team_name": "Test Team",
                                          "team_colour": "3671C6"}))
        reference.append(event("stint", {**base, "driver_number": driver, "stint_number": 1, "compound": "MEDIUM",
                                         "lap_start": 1, "lap_end": count, "tyre_age_at_start": 2}))
        lap_start = START
        for lap in range(1, count + 1):
            duration, rows = _lap(driver, lap, lap_start, rng)
            laps[(driver, lap)] = (lap_start, duration)
            reference.append(event("lap", {**base, "driver_number": driver, "lap_number": lap,
                                           "date_start": lap_start.isoformat(), "lap_duration": duration,
                                           "is_pit_out_lap": (driver, lap) == (2, 5)}))
            car += [event("car_data", row) for row in rows]
            lap_start += timedelta(seconds=duration)
    pit_date = laps[(2, 5)][0]
    reference.append(event("pit", {**base, "driver_number": 2, "date": pit_date.isoformat(), "lap_number": 4,
                                   "lane_duration": 22.0, "stop_duration": 2.4}))
    return reference, car, laps


def seed(processor) -> dict[tuple[int, int], tuple[datetime, float]]:
    """Feeds the synthetic race through the real consumer path. Returns each lap's start and duration."""
    reference, car, laps = race()
    batch = messages(reference, topic="f1.session.reference") + messages(car, topic="f1.telemetry.raw", partition=1)
    for i in range(0, len(batch), 500):
        assert processor.process(batch[i:i + 500]).dead_letters == []
    return laps
