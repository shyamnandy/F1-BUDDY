"""Lap segmentation, telemetry completeness and the clean-lap filter (spec §9.1, §9.3)."""

from datetime import timedelta

from analytics_fixtures import load, ts

from app.analytics.laps import Completeness, LapRow, classify_laps, completeness, lap_windows
from app.analytics.race_periods import RacePeriod, derive_race_periods

START = ts("2026-09-26T12:00:00+00:00")


def at(seconds):
    return START + timedelta(seconds=seconds)


# ------------------------------------------------------------------ completeness (thresholds: verification notes §4)

def test_a_lap_sampled_every_quarter_second_is_complete():
    result = completeness(valid_samples=400, first=at(0.1), last=at(99.9), max_inner_gap=0.44, start=at(0), end=at(100))
    assert result == Completeness(valid_samples=400, rate=4.0, max_gap=0.44, complete=True)


def test_a_25_second_hole_makes_a_lap_incomplete():
    assert not completeness(valid_samples=380, first=at(0.1), last=at(99.9), max_inner_gap=2.6,
                            start=at(0), end=at(100)).complete


def test_a_missing_start_of_lap_counts_as_a_gap():
    result = completeness(valid_samples=380, first=at(3.0), last=at(99.9), max_inner_gap=0.4, start=at(0), end=at(100))
    assert (result.max_gap, result.complete) == (3.0, False)


def test_too_few_samples_per_second_is_incomplete():
    assert not completeness(valid_samples=320, first=at(0.2), last=at(99.8), max_inner_gap=0.5,
                            start=at(0), end=at(100)).complete  # 3.2 samples/s


def test_a_lap_without_samples_is_incomplete():
    assert completeness(0, None, None, None, at(0), at(100)) == Completeness(0, 0.0, 100.0, False)


# ------------------------------------------------------------------ windows

def test_a_lap_ends_where_the_next_one_starts_and_the_last_lap_by_its_duration():
    rows = [LapRow(3, 50, at(0), 107.0, False), LapRow(3, 51, at(107.2), 106.5, False)]
    assert lap_windows(rows) == {(3, 50): (at(0), at(107.2)), (3, 51): (at(107.2), at(213.7))}


# ------------------------------------------------------------------ clean-lap filter, on VER's real Baku race

def ver_laps():
    return [LapRow(r["driver_number"], r["lap_number"], ts(r["date_start"]), r["lap_duration"], r["is_pit_out_lap"])
            for r in load(11377, "laps.json") if r["driver_number"] == 3]


def classify_ver(complete_laps=None):
    periods = derive_race_periods(load(11377, "race_control.json"), 2026)
    pit_in_laps = {(p["driver_number"], p["lap_number"]) for p in load(11377, "pit.json")}
    windows = lap_windows(ver_laps())
    full = Completeness(400, 3.7, 0.5, True)
    completes = {key: full for key in windows if complete_laps is None or key[1] in complete_laps}
    return {c.lap_number: c for c in classify_laps(ver_laps(), pit_in_laps, periods, completes)}


def test_every_excluded_lap_says_why():
    laps = classify_ver()

    assert laps[1].reasons == ["lap_1"]
    assert "in_lap" in laps[31].reasons and "race_period:SC" in laps[31].reasons      # pitted under SC 1
    assert laps[32].reasons == ["pit_out_lap", "race_period:SC"]
    assert laps[36].reasons == ["in_lap", "race_period:SC"]                            # field sent through the pit lane
    assert all(not laps[n].clean for n in range(31, 39))                               # both Safety Cars
    # Boundaries: lap 30 ended at 11:57:58.755, before SC 1 (11:58:05); lap 39 began after the last TRACK CLEAR.
    assert laps[30].clean and laps[39].clean
    assert laps[28].clean and laps[28].reasons == []
    assert laps[51].clean


def test_laps_without_complete_telemetry_are_excluded():
    laps = classify_ver(complete_laps={28, 29})
    assert laps[28].clean
    assert laps[27].reasons == ["telemetry_incomplete"]


def test_slow_but_clean_laps_are_flagged_not_excluded():
    rows = [LapRow(3, n, at(n * 110), 100.0, False) for n in range(2, 12)]
    rows.append(LapRow(3, 12, at(12 * 110), 108.0, False))  # > 107 % of the 100 s median
    windows = lap_windows(rows)
    full = Completeness(400, 3.7, 0.5, True)

    classes = {c.lap_number: c for c in classify_laps(rows, set(), [], {k: full for k in windows})}

    assert classes[12].clean and classes[12].flags == ["slower_than_107pct"]
    assert classes[5].flags == []


def test_an_open_race_period_excludes_every_lap_after_it_started():
    rows = [LapRow(3, n, at(n * 100), 100.0, False) for n in range(2, 8)]
    open_sc = [RacePeriod("SC", at(450), None, 4, None)]
    full = Completeness(400, 3.7, 0.5, True)

    classes = {c.lap_number: c for c in classify_laps(rows, set(), open_sc, {k: full for k in lap_windows(rows)})}

    assert classes[3].clean
    assert all("race_period:SC" in classes[n].reasons for n in (4, 5, 6, 7))
