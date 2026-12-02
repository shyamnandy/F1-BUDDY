"""The race story: moments in lap order (Phase 8 slice 2A)."""

from datetime import UTC, datetime, timedelta

from app.analytics.race_state import lap_times
from app.analytics.race_story import lap_time_text, race_story

T0 = datetime(2026, 9, 26, 11, 3, 50, tzinfo=UTC)
DRIVERS = {1: {"name_acronym": "AAA"}, 2: {"name_acronym": "BBB"}}


def lap(driver, n, duration):
    return {"driver_number": driver, "lap_number": n, "date_start": T0 + timedelta(seconds=100 * (n - 1)),
            "lap_duration": duration}


def small_race():
    # Car 1 completes 3 laps; car 2 completes lap 1 and has a timeless lap 2 (it retires there).
    return [lap(1, 1, 100.0), lap(1, 2, 99.0), lap(1, 3, 98.5), lap(2, 1, 101.0), lap(2, 2, None)]


def test_story_without_results_ends_with_the_chequered_flag():
    laps = small_race()
    moments = race_story(times=lap_times(laps), laps=laps, periods=[], messages=[], results=[], drivers=DRIVERS,
                         total_laps=3)
    assert [(m["lap"], m["kind"]) for m in moments] == [(1, "start"), (2, "retirement"), (3, "fastest_lap"),
                                                         (3, "finish")]
    assert moments[0]["detail"] == "AAA leads after lap 1"
    assert (moments[1]["title"], moments[1]["detail"], moments[1]["provenance"]) == ("BBB retires", "After 1 lap",
                                                                                      "derived")
    assert (moments[-1]["title"], moments[-1]["detail"]) == ("Chequered flag", "Official classification not published yet")


def test_results_make_retirements_official_and_name_the_winner():
    laps = small_race()
    results = [{"position": 1, "driver_number": 1, "status": "Finished", "gap_to_leader_s": None},
               {"position": None, "driver_number": 2, "status": "DNF", "gap_to_leader_s": None}]
    moments = race_story(times=lap_times(laps), laps=laps, periods=[], messages=[], results=results, drivers=DRIVERS,
                         total_laps=3)
    retired = next(m for m in moments if m["kind"] == "retirement")
    assert (retired["lap"], retired["provenance"]) == (2, "official")
    assert moments[-1]["title"] == "AAA wins"


def test_lap_time_text_pads_seconds():
    assert lap_time_text(104.916) == "1:44.916" and lap_time_text(61.5) == "1:01.500"
