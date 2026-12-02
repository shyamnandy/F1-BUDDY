"""The circuit's character from one lap's telemetry: speed classes and full-throttle straights (pure functions)."""

from app.analytics.circuit_profile import circuit_profile, full_throttle_stretches, speed_class


def test_speed_classes_follow_the_bands():
    assert [speed_class(v) for v in (80.0, 119.9, 120.0, 199.9, 200.0, 260.0)] == \
        ["slow", "slow", "medium", "medium", "fast", "fast"]


def test_a_full_throttle_run_needs_300_m():
    d = [i * 10.0 for i in range(100)]
    thr = [100.0] * 25 + [40.0] * 5 + [100.0] * 50 + [None] + [100.0] * 19
    spd = [200.0 + i for i in range(100)]
    out = full_throttle_stretches(d, thr, spd)
    assert [(s["start_m"], s["end_m"]) for s in out] == [(300.0, 790.0)]
    assert out[0]["top_speed_kmh"] == 279.0 and out[0]["length_m"] == 490.0


def test_zones_without_turn_labels_keep_their_zone_names():
    report = {"zones": [{"label": "Zone 1", "min_m": 400.0, "min_speed_kmh": 95.0, "min_gear": 2}],
              "trace": {"distance_m": [0.0, 10.0], "speed": [100.0, 110.0], "throttle": [100.0, 100.0]},
              "full_throttle_share": 0.6}
    assert circuit_profile(report)["corners"][0] == {"label": "Zone 1", "at_m": 400.0, "min_speed_kmh": 95.0,
                                                     "min_gear": 2, "speed_class": "slow"}


def test_straights_say_which_corner_they_follow_and_zones_without_a_minimum_are_skipped():
    d = [i * 10.0 for i in range(100)]
    report = {"zones": [{"label": "Turn 1", "min_m": 100.0, "min_speed_kmh": 80.0, "min_gear": 2},
                        {"label": "Turn 2", "min_m": 200.0, "min_speed_kmh": None, "min_gear": 3}],
              "trace": {"distance_m": d, "speed": [250.0] * 100, "throttle": [0.0] * 40 + [100.0] * 60},
              "full_throttle_share": 0.60049}
    out = circuit_profile(report)
    assert [c["label"] for c in out["corners"]] == ["Turn 1"] and out["counts"] == {"slow": 1, "medium": 0, "fast": 0}
    assert out["straights"][0]["after"] == "Turn 1" and out["longest_straight"] == out["straights"][0]
    assert out["full_throttle_share"] == 0.6 and out["lap_length_m"] == 990
