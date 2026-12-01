"""Race-control message kinds and the cars a message names (Phase 8 design: get_race_control)."""

import pytest

from app.analytics.race_control import cars_in, message_kind


@pytest.mark.parametrize("message, kind", [
    ({"category": "SafetyCar", "message": "SAFETY CAR DEPLOYED"}, "safety_car"),
    ({"category": "Other", "message": "FIA STEWARDS: 10 SECOND TIME PENALTY FOR CAR 43 (COL) - CAUSING A COLLISION "
                                      "(16:11:31)"}, "penalties"),
    ({"category": "Other", "message": "CAR 5 (BOR) LAP DELETED - TRACK LIMITS AT TURN 1 LAP 36 16:11:35 (PIT)"},
     "track_limits"),
    ({"category": "Other", "message": "TURN 7 INCIDENT INVOLVING CAR 5 (BOR) NOTED - YELLOW FLAG INFRINGEMENT"},
     "investigations"),
    ({"category": "Flag", "flag": "YELLOW", "message": "YELLOW IN TRACK SECTOR 6"}, "flags"),
    ({"category": "Other", "message": "RISK OF RAIN FOR THE F1 RACE IS 0%"}, "other")])
def test_message_kinds(message, kind):
    assert message_kind(message) == kind


def test_cars_named_in_a_message():
    assert cars_in({"driver_number": None,
                    "message": "TURN 1 INCIDENT INVOLVING CARS 1 (NOR), 10 (GAS) AND 43 (COL) NOTED"}) == {1, 10, 43}
    assert cars_in({"driver_number": 77, "message": "WAVED BLUE FLAG FOR CAR 77 (BOT) TIMED AT 15:47:32"}) == {77}
    assert cars_in({"driver_number": None, "message": "LAPPED CARS MAY NOW OVERTAKE THE SAFETY CAR: 77"}) == set()
