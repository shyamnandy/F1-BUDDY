"""Race state at a lap (spec Phase 8): order, gaps, tyres, stops, track status, fastest lap."""

from datetime import UTC, datetime, timedelta

from app.analytics.race_periods import RacePeriod
from app.analytics.race_state import (
    fastest_lap,
    lap_times,
    laps_completed_at,
    latest_message,
    race_start,
    real_stops,
    running_order,
    track_status,
    tyre_on_lap,
    unfinished_laps,
)

T0 = datetime(2026, 9, 26, 11, 3, 50, 711000, tzinfo=UTC)


def s(x):
    return timedelta(seconds=x)


def lap(driver, n, start, duration):
    return {"driver_number": driver, "lap_number": n, "date_start": start, "lap_duration": duration}


def st(driver, n, compound, lap_start, lap_end, age):
    return {"driver_number": driver, "stint_number": n, "compound": compound, "lap_start": lap_start,
            "lap_end": lap_end, "tyre_age_at_start": age}


def test_cars_rank_by_laps_completed_then_time():
    order = running_order({1: [100.0, 100.0], 2: [99.0, 100.5], 3: [101.0]}, [], 2, {}, set())
    assert [(r.position, r.driver_number, r.laps_completed) for r in order] == [(1, 2, 2), (2, 1, 2), (3, 3, 1)]
    assert (order[0].behind_leader_s, order[1].behind_leader_s, order[1].behind_car_ahead_s) == (0.0, 0.5, 0.5)


def test_a_lap_without_a_time_uses_the_line_crossing_timestamps():
    laps = [lap(1, 1, T0, 100.0), lap(1, 2, T0 + s(100), None), lap(1, 3, T0 + s(201.5), 99.0)]
    assert lap_times(laps) == {1: [100.0, 101.5, 99.0]}


def test_timestamps_may_be_iso_strings():
    laps = [lap(1, 1, T0.isoformat(), 100.0), lap(1, 2, (T0 + s(100)).isoformat(), None),
            lap(1, 3, (T0 + s(201.5)).isoformat(), 99.0)]
    assert lap_times(laps) == {1: [100.0, 101.5, 99.0]} and race_start(laps) == T0


def test_a_lap_never_finished_ends_the_count():
    laps = [lap(5, 1, T0, 100.0), lap(5, 2, T0 + s(100), None)]
    assert lap_times(laps) == {5: [100.0]} and unfinished_laps(laps) == {5}


def test_retired_cars_come_last_without_gaps():
    order = running_order({1: [100.0] * 3, 2: [101.0]}, [], 3, {2: "DNF"}, set())
    assert (order[1].driver_number, order[1].retired, order[1].behind_leader_s) == (2, True, None)
    assert (order[1].laps_behind, order[1].behind_car_ahead_s) == (None, None)


def test_a_car_without_status_is_retired_only_if_unfinished():
    order = running_order({1: [100.0] * 3, 2: [101.0]}, [], 3, {}, {2})
    assert order[1].retired is True


def test_a_car_missing_its_latest_lap_is_not_called_retired():
    order = running_order({1: [100.0] * 3, 2: [101.0] * 2}, [], 3, {}, set())
    assert (order[1].retired, order[1].laps_completed) == (False, 2)


def test_a_lapped_car_counts_the_laps_it_is_down():
    order = running_order({1: [100.0] * 3, 2: [160.0, 160.0]}, [], 3, {2: "Finished"}, set())
    assert (order[1].laps_behind, order[1].retired, order[1].behind_car_ahead_s) == (1, False, None)


def test_a_stint_split_without_new_tyres_is_not_a_stop():
    stints = [st(63, 1, "MEDIUM", 1, 31, 2), st(63, 2, "SOFT", 32, 36, 0), st(63, 3, "SOFT", 37, 51, 5),
              st(30, 1, "SOFT", 1, 31, 0), st(30, 2, "MEDIUM", 32, 36, 0), st(30, 3, "SOFT", 37, 51, 0)]
    assert real_stops(stints) == {63: [32], 30: [32, 37]}
    assert tyre_on_lap(stints, 63, 30) == ("MEDIUM", 32) and tyre_on_lap(stints, 63, 51) == ("SOFT", 20)


def test_an_open_last_stint_covers_every_later_lap():
    stints = [st(1, 1, "HARD", 1, None, 0)]
    assert tyre_on_lap(stints, 1, 40) == ("HARD", 40)


def test_stops_count_once_the_out_lap_is_done():
    stints = [st(1, 1, "MEDIUM", 1, 2, 0), st(1, 2, "HARD", 3, 4, 0)]

    def at(n):
        return running_order({1: [100.0] * 4}, stints, n, {}, set())[0]

    assert (at(2).stops, at(2).compound, at(3).stops, at(3).compound) == (0, "MEDIUM", 1, "HARD")


def test_the_moment_resolves_to_the_leaders_lap():
    times = {1: [100.0, 100.0], 2: [101.0, 101.0]}
    assert [laps_completed_at(times, T0, T0 + s(x)) for x in (99, 100, 199.9, 200, 900)] == [0, 1, 1, 2, 2]


def test_fastest_lap_so_far_ignores_later_laps():
    laps = [lap(1, 1, T0, 102.0), lap(2, 1, T0, 101.0), lap(1, 2, T0 + s(102), 99.0)]
    assert fastest_lap(laps, 1) == {"driver_number": 2, "lap": 1, "time_s": 101.0}
    assert fastest_lap(laps, 2)["time_s"] == 99.0


def test_fastest_lap_ties_go_to_the_earlier_lap_then_lower_car():
    laps = [lap(5, 2, T0, 90.0), lap(7, 1, T0, 90.0), lap(3, 2, T0, 90.0)]
    assert fastest_lap(laps, 9) == {"driver_number": 7, "lap": 1, "time_s": 90.0}
    assert fastest_lap([lap(1, 1, T0, None)], 9) is None


def test_track_status_follows_periods_then_the_chequered_flag():
    sc = RacePeriod("SC", T0 + s(10), T0 + s(20), 3, 4)
    flag = {"date": T0 + s(30), "category": "Flag", "flag": "CHEQUERED", "message": "CHEQUERED FLAG"}
    assert [track_status([sc], [flag], T0 + s(x)) for x in (5, 10, 19, 20, 30)] == [
        "GREEN", "SC", "SC", "GREEN", "CHEQUERED"]


def test_latest_message_skips_blue_flags():
    msgs = [{"date": T0, "flag": "YELLOW", "message": "YELLOW IN TRACK SECTOR 6"},
            {"date": T0 + s(1), "flag": "BLUE", "message": "WAVED BLUE FLAG FOR CAR 77 (BOT)"}]
    assert latest_message(msgs, T0 + s(2))["message"] == "YELLOW IN TRACK SECTOR 6"
    assert latest_message(msgs, T0 - s(1)) is None


def test_messages_sharing_a_date_resolve_to_the_one_listed_last():
    # Race control often issues messages together (OpenF1 dates are whole seconds); the list keeps their order.
    msgs = [{"date": T0, "flag": "DOUBLE YELLOW", "message": "DOUBLE YELLOW IN TRACK SECTOR 7"},
            {"date": T0, "flag": "YELLOW", "message": "YELLOW IN TRACK SECTOR 6"}]
    assert latest_message(msgs, T0)["message"] == "YELLOW IN TRACK SECTOR 6"


def test_messages_may_carry_iso_dates():
    msgs = [{"date": T0.isoformat(), "flag": "CHEQUERED", "message": "CHEQUERED FLAG"}]
    assert track_status([], msgs, T0) == "CHEQUERED" and latest_message(msgs, T0)["flag"] == "CHEQUERED"
