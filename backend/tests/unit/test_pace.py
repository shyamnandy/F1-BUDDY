from app.analytics.laps import LapClass
from app.analytics.pace import pace_table


def clean(driver, lap, seconds):
    return LapClass(driver, lap, seconds, True)


def test_pace_table_hand_known_values():
    classes = [
        LapClass(1, 1, 90.5, False, ["lap_1"]),
        clean(1, 2, 90.0), clean(1, 3, 91.0), clean(1, 4, 92.0), clean(1, 5, 93.0),
        LapClass(1, 6, 120.0, False, ["race_period:SC", "in_lap"]),
        clean(2, 2, 89.0), clean(2, 3, 89.5), clean(2, 4, 95.0),
        clean(3, 2, 88.0), clean(3, 3, 88.1),
    ]
    stints = [{"driver_number": 1, "stint_number": 1, "compound": "MEDIUM", "lap_start": 1, "lap_end": 6},
              {"driver_number": 2, "stint_number": 1, "compound": "HARD", "lap_start": 1, "lap_end": 4}]
    table = pace_table(classes, stints, order=[2, 1, 3])
    assert [r["driver_number"] for r in table["drivers"]] == [2, 1, 3]
    one = table["drivers"][1]
    assert one["best_clean_s"] == 90.0 and one["best_clean_lap"] == 2
    assert one["median_clean_s"] == 91.5
    assert one["std_s"] == 1.291 and one["mad_s"] == 1.0
    assert one["clean_laps"] == 4 and one["excluded_laps"] == 2 and one["laps"] == 6
    assert one["excluded"] == {"lap_1": 1, "race_period:SC": 1, "in_lap": 1}
    assert one["rank"] == 2 and one["behind_best_median_s"] == 2.0
    assert one["stints"][0]["clean_laps"] == 4
    assert one["stints"][0]["median_clean_s"] == 91.5
    assert one["stints"][0]["degradation_s_per_lap"] == 1.0
    assert table["drivers"][0]["rank"] == 1 and table["drivers"][0]["behind_best_median_s"] == 0.0
    three = table["drivers"][2]
    assert three["rank"] is None and three["behind_best_median_s"] is None and three["stints"] == []
    assert (table["total_laps"], table["clean_laps"], table["ranked"]) == (11, 9, 2)


def test_equal_medians_rank_by_best_lap_then_number():
    classes = [
        clean(44, 1, 90.0), clean(44, 2, 91.0), clean(44, 3, 92.0),
        clean(16, 1, 89.0), clean(16, 2, 91.0), clean(16, 3, 93.0),
        clean(1, 1, 90.0), clean(1, 2, 91.0), clean(1, 3, 92.0),
    ]
    table = pace_table(classes, [], [44, 16, 1])
    ranks = {r["driver_number"]: r["rank"] for r in table["drivers"]}
    assert ranks == {16: 1, 1: 2, 44: 3}
