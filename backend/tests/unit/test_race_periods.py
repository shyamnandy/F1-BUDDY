"""Race periods from race control (spec §9.2), checked against real messages (verification notes §3.7).

Expected periods were read off the recorded messages by hand.
"""

from analytics_fixtures import load, ts

from app.analytics.race_periods import RacePeriod, derive_race_periods


def periods(session_key, year):
    return derive_race_periods(load(session_key, "race_control.json"), year)


def test_baku_2026_two_safety_cars_end_at_track_clear():
    assert periods(11377, 2026) == [
        RacePeriod("SC", ts("2026-09-26T11:58:05+00:00"), ts("2026-09-26T12:11:14+00:00"), 31, 35),
        RacePeriod("SC", ts("2026-09-26T12:12:40+00:00"), ts("2026-09-26T12:18:53+00:00"), 36, 38),
    ]


def test_miami_2024_uses_the_2024_vsc_wording():
    assert periods(9507, 2024) == [
        RacePeriod("VSC", ts("2024-05-05T20:37:57+00:00"), ts("2024-05-05T20:38:49+00:00"), 23, 23),
        RacePeriod("SC", ts("2024-05-05T20:47:06+00:00"), ts("2024-05-05T20:56:01+00:00"), 28, 32),
    ]


def test_suzuka_2024_red_flag_ends_at_the_restart_not_at_track_clear():
    # RED FLAG 05:04:24 (lap 1); TRACK CLEAR 05:22:31 happens during the stoppage; SESSION STARTED 05:32:00.407 restarts.
    assert periods(9496, 2024) == [
        RacePeriod("RED", ts("2024-04-07T05:04:24+00:00"), ts("2024-04-07T05:32:00.407+00:00"), 1, 2),
    ]


def message(time, text, category="SafetyCar", flag=None, scope=None, lap=10):
    return {"date": f"2026-09-26T{time}+00:00", "message": text, "category": category, "flag": flag,
            "scope": scope, "lap_number": lap}


def test_a_vsc_turned_into_a_safety_car_is_closed_when_the_safety_car_is_deployed():
    found = derive_race_periods([
        message("12:00:00", "VSC DEPLOYED"),
        message("12:01:30", "SAFETY CAR DEPLOYED", lap=11),
        message("12:05:00", "SAFETY CAR IN THIS LAP", lap=13),
        message("12:06:40", "TRACK CLEAR", category="Flag", flag="CLEAR", scope="Track", lap=13),
    ], 2026)

    assert found == [
        RacePeriod("VSC", ts("2026-09-26T12:00:00+00:00"), ts("2026-09-26T12:01:30+00:00"), 10, 11),
        RacePeriod("SC", ts("2026-09-26T12:01:30+00:00"), ts("2026-09-26T12:06:40+00:00"), 11, 13),
    ]


def test_a_period_without_its_end_is_kept_open():
    found = derive_race_periods([message("12:00:00", "SAFETY CAR DEPLOYED")], 2026)
    assert found == [RacePeriod("SC", ts("2026-09-26T12:00:00+00:00"), None, 10, None)]


def test_a_local_track_clear_does_not_end_a_safety_car_before_it_comes_in():
    found = derive_race_periods([
        message("12:00:00", "SAFETY CAR DEPLOYED"),
        message("12:02:00", "TRACK CLEAR", category="Flag", flag="CLEAR", scope="Track"),
        message("12:04:00", "SAFETY CAR IN THIS LAP", lap=12),
        message("12:05:30", "TRACK CLEAR", category="Flag", flag="CLEAR", scope="Track", lap=12),
    ], 2026)
    assert found == [RacePeriod("SC", ts("2026-09-26T12:00:00+00:00"), ts("2026-09-26T12:05:30+00:00"), 10, 12)]
