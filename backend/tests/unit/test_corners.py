"""Turn numbers from circuit data (spec §9.4, verification notes §9): parsing and zone labelling."""

import pytest

from app.analytics.corners import Corner, label_zones, parse_circuit
from app.analytics.distance import Zone


def test_parse_reads_corners_and_the_outline_length_in_metres():
    # A 1000 x 1000 decimetre square: perimeter 4000 dm = 400 m. Corner lengths are decimetres along the lap.
    data = {"x": [0, 1000, 1000, 0], "y": [0, 0, 1000, 1000],
            "corners": [{"number": 1, "letter": "", "length": 1000.0}, {"number": 2, "letter": "a", "length": 2500.0}]}

    track_length, corners = parse_circuit(data)

    assert track_length == pytest.approx(400.0)
    assert corners == [Corner(1, "", 100.0), Corner(2, "a", 250.0)]


def zone(n, min_m):
    return Zone(n, f"Zone {n}", min_m - 60.0, min_m, 100.0)


CORNERS = [Corner(1, "", 100.0), Corner(2, "", 250.0)]


def test_zones_near_a_corner_take_its_number_and_others_keep_theirs():
    labelled = label_zones([zone(1, 98.0), zone(2, 252.0), zone(3, 330.0)], CORNERS, track_length=400.0, lap_length=400.0)
    assert [z.label for z in labelled] == ["Turn 1", "Turn 2", "Zone 3"]  # 330 m is 80 m from Turn 2


def test_distances_are_scaled_to_the_circuit_datas_lap_length():
    # Integrated laps come out shorter than the outline: 95 m of a 380 m lap is 100 m of a 400 m outline.
    assert label_zones([zone(1, 95.0)], CORNERS, track_length=400.0, lap_length=380.0)[0].label == "Turn 1"


def test_two_corners_almost_equally_close_are_both_named():
    tight = [Corner(11, "", 280.7), Corner(12, "", 286.4)]
    assert label_zones([zone(1, 283.8)], tight, track_length=400.0, lap_length=400.0)[0].label == "Turn 11/12"


def test_without_circuit_data_zones_keep_their_numbers():
    assert label_zones([zone(1, 98.0)], [], track_length=None, lap_length=400.0)[0].label == "Zone 1"
