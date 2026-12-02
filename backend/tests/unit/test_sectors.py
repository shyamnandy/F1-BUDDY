from app.analytics.sectors import racing_laps, sector_summary


def lap(driver, n, out=False, s=(30.0, 40.0, 20.0), speed=None):
    return {"driver_number": driver, "lap_number": n, "is_pit_out_lap": out, "duration_sector_1": s[0],
            "duration_sector_2": s[1], "duration_sector_3": s[2], "st_speed": speed}


def test_racing_laps_leave_out_lap_one_pit_laps_and_neutralised_laps():
    laps = [lap(1, n, out=(n == 4)) for n in range(1, 8)]
    kept = racing_laps(laps, pit_in={(1, 3)}, period_laps=[(5, 6)])
    assert [l["lap_number"] for l in kept] == [2, 7]


def test_sector_summary_gives_best_median_top_speed_and_field_best():
    laps = [lap(1, 2, s=(30.0, 41.0, 20.0), speed=300), lap(1, 3, s=(32.0, 40.0, 21.0), speed=310),
            lap(1, 4, s=(31.0, 42.0, None)), lap(2, 2, s=(29.5, 43.0, 22.0))]
    out = sector_summary(laps)
    assert out["field_best"][0] == {"sector": 1, "time_s": 29.5, "driver_number": 2}
    d1 = out["drivers"][1]
    assert d1["laps_used"] == 3 and d1["best"] == [30.0, 40.0, 20.0] and d1["median"] == [31.0, 41.0, 20.5]
    assert d1["top_speed_kmh"] == 310 and out["drivers"][2]["top_speed_kmh"] is None


def test_top_speed_uses_every_lap_not_just_racing_laps():
    racing = [lap(1, 2, speed=300)]
    everything = racing + [lap(1, 1, speed=330)]
    assert sector_summary(racing, everything)["drivers"][1]["top_speed_kmh"] == 330
