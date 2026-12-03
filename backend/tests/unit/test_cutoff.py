"""cut_session trims a loaded session to the laps run so far (live demo redesign §7.4): nothing after lap N survives."""

from datetime import timedelta

from app.analytics.cutoff import cut_session, lap_end_time
from app.services.analytics_service import SessionContext
from analytics_fixtures import ts

START = ts("2026-09-20T11:03:00+00:00")
LAP_S = 100.0
TOTAL = 20


def _lap(driver: int, n: int, duration: float | None = LAP_S) -> dict:
    return {"driver_number": driver, "lap_number": n, "date_start": START + timedelta(seconds=(n - 1) * LAP_S),
            "lap_duration": duration, "is_pit_out_lap": False}


def context() -> SessionContext:
    laps = [_lap(d, n) for d in (1, 2) for n in range(1, TOTAL + 1)]
    end9 = START + timedelta(seconds=9 * LAP_S)
    return SessionContext(
        session={"session_key": 7, "year": 2026},
        laps=laps,
        pits=[{"driver_number": 1, "lap_number": 8, "date": START}, {"driver_number": 2, "lap_number": 14, "date": START}],
        race_control=[{"date": end9, "lap_number": 9, "message": "at the end of lap 9"},
                      {"date": end9 + timedelta(seconds=1), "lap_number": 10, "message": "one second later"}],
        stints=[{"driver_number": 1, "stint_number": 1, "lap_start": 1, "lap_end": 4},
                {"driver_number": 1, "stint_number": 2, "lap_start": 5, "lap_end": 20},
                {"driver_number": 2, "stint_number": 1, "lap_start": 1, "lap_end": 11},
                {"driver_number": 2, "stint_number": 2, "lap_start": 12, "lap_end": None}],
        weather=[{"date": end9}, {"date": end9 + timedelta(seconds=60)}],
        drivers={1: {"name_acronym": "ONE"}, 2: {"name_acronym": "TWO"}},
        corners=[],
        track_length=3000.0,
    )


def test_lap_end_time_is_when_the_leader_finished_that_lap():
    ctx = context()
    ctx.laps.append({**_lap(3, 9), "lap_duration": LAP_S + 5})  # a car behind crosses the line 5 s later
    ctx.laps.append({**_lap(4, 9), "lap_duration": LAP_S - 2})  # the leader
    assert lap_end_time(ctx, 9) == START + timedelta(seconds=9 * LAP_S - 2)


def test_lap_end_time_is_none_without_a_timed_lap():
    ctx = context()
    assert lap_end_time(ctx, 30) is None


def test_no_lap_or_pit_after_the_cut():
    cut = cut_session(context(), 9)
    assert cut.laps and max(l["lap_number"] for l in cut.laps) == 9
    assert [p["lap_number"] for p in cut.pits] == [8]


def test_stints_running_at_the_cut_are_open_and_later_ones_dropped():
    cut = cut_session(context(), 9)
    # A stint still running at lap 9 has no end yet: "5-9" would read as a stint that ended on lap 9.
    assert [(s["driver_number"], s["lap_start"], s["lap_end"]) for s in cut.stints] == [(1, 1, 4), (1, 5, None),
                                                                                        (2, 1, None)]
    ended_at_the_cut = cut_session(context(), 11)
    assert (2, 1, 11) in [(s["driver_number"], s["lap_start"], s["lap_end"]) for s in ended_at_the_cut.stints]


def test_race_control_and_weather_stop_at_the_end_of_the_lap():
    cut = cut_session(context(), 9)
    assert [m["message"] for m in cut.race_control] == ["at the end of lap 9"]
    assert len(cut.weather) == 1


def test_a_cut_at_the_last_lap_is_the_same_object():
    ctx = context()
    assert cut_session(ctx, TOTAL) is ctx
    assert cut_session(ctx, TOTAL + 5) is ctx


def test_the_original_is_not_changed():
    ctx = context()
    cut_session(ctx, 9)
    assert len(ctx.laps) == 2 * TOTAL and len(ctx.pits) == 2 and len(ctx.race_control) == 2
    assert ctx.stints[1]["lap_end"] == 20 and ctx.stints[3]["lap_end"] is None


def test_other_fields_are_shared():
    ctx = context()
    cut = cut_session(ctx, 9)
    assert cut.drivers is ctx.drivers and cut.session is ctx.session and cut.track_length == ctx.track_length
