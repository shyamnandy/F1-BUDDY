"""Key takeaways: deterministic sentences with evidence (Phase 8 slice 2A)."""

from datetime import UTC, datetime
from types import SimpleNamespace

from app.analytics.race_periods import RacePeriod
from app.analytics.takeaways import display_name, ordinal, takeaways

T = datetime(2026, 9, 26, 12, 0, tzinfo=UTC)


def result(position, number, acronym, full_name, team, gap, status="Finished", laps=51):
    return {"position": position, "driver_number": number, "acronym": acronym, "full_name": full_name,
            "team_name": team, "gap_to_leader_s": gap, "status": status, "laps": laps}


RESULTS = [result(1, 63, "RUS", "George RUSSELL", "Mercedes", None), result(2, 3, "VER", "Max VERSTAPPEN", "Red Bull", 0.196),
           result(3, 31, "OCO", "Esteban OCON", "Haas F1 Team", 5.0), result(4, 87, "BEA", "Oliver BEARMAN",
                                                                             "Haas F1 Team", 5.74)]
LAP1 = [SimpleNamespace(driver_number=n, position=p) for p, n in enumerate([63, 3, 87, 31], start=1)]
FASTEST = {"driver_number": 63, "lap": 49, "time_s": 104.916, "acronym": "RUS", "full_name": "George RUSSELL"}
PERIODS = [RacePeriod("SC", T, T, 31, 35), RacePeriod("SC", T, T, 36, 38)]


def build(persona="fan", **over):
    args = dict(results=RESULTS, lap1_order=LAP1, periods=PERIODS, story=[], fastest=FASTEST,
                tyre_at_fastest=("SOFT", 18), strongest_anomaly=None, summed_gap_s=0.316) | over
    return takeaways(persona, **args)


def test_display_name_title_cases_the_surname_only():
    assert display_name("George RUSSELL", "RUS") == "George Russell"
    assert display_name("Andrea Kimi ANTONELLI", "ANT") == "Andrea Kimi Antonelli"
    assert display_name(None, "RUS") == "RUS" and ordinal(12) == "12th" and ordinal(2) == "2nd"


def test_fan_takeaways_tell_the_race_in_sentences():
    items = {i["id"]: i for i in build()}
    assert list(items) == ["winner", "biggest_gain", "safety_cars", "closest_teammates", "fastest_lap"]
    assert items["winner"]["text"] == "George Russell won by 0.196 s from Max Verstappen."
    assert items["biggest_gain"]["text"] == "Esteban Ocon gained 1 place after lap 1 to finish 3rd."
    assert items["safety_cars"]["text"] == "Two Safety Car periods, laps 31–35 and 36–38, bunched the field."
    assert items["closest_teammates"]["text"] == (
        "Haas teammates Esteban Ocon and Oliver Bearman finished 0.740 s apart.")
    assert items["fastest_lap"]["text"] == "George Russell set the fastest lap, 1:44.916 on lap 49."


def test_fan_takeaways_without_results_skip_result_lines():
    ids = [i["id"] for i in build(results=[], lap1_order=[])]
    assert ids == ["safety_cars", "fastest_lap"]


def test_engineer_takeaways_name_the_numbers():
    items = build("engineer")
    assert items[0]["text"] == "Official margin 0.196 s; on summed lap times it was 0.316 s (timing gaps and penalties differ)."
    assert items[1]["text"] == "Fastest lap 1:44.916, RUS on lap 49, on 18-lap-old softs."
    assert items[-1]["text"] == "Anomaly detection hasn't run for this session." and items[-1]["evidence"]["anomaly_id"] is None


def test_engineer_anomaly_carries_its_id():
    anomaly = {"anomaly_id": "abc", "driver_number": 3, "lap_number": 12, "explanation": "Late braking."}
    last = build("engineer", strongest_anomaly=anomaly)[-1]
    assert last["text"] == "Strongest anomaly: Late braking."
    assert last["evidence"] == {"kind": "anomaly", "lap": 12, "drivers": [3], "anomaly_id": "abc"}
