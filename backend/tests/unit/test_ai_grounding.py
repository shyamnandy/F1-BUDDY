"""The grounding check (spec §11.7): every number in an answer must come from a tool result (within rounding) or be
an identifier (lap, car, turn or zone number, a year from the context)."""

import pytest

from app.ai.grounding import check, extract_numbers

RESULTS = [{"lap_delta_s": 0.365, "laps": {"a": {"lap": 28, "lap_duration_s": 107.37}},
            "zones": [{"label": "Turn 1", "a": {"onset_m": 1150.0, "min_speed_kmh": 96.4}}],
            "full_throttle_share": 0.652, "rpm_by_gear": {"8": 11197.0}, "max_speed_kmh": 334,
            "limitations": ["Braking points are resolvable to about 22.4 m (sampling)."]}]
CONTEXT = "Session 11377: 2026 Baku Race (Baku, Azerbaijan); 51 laps."


@pytest.mark.parametrize(("text", "values"), [
    ("VER was 0.365 s slower", [0.365]),
    ("a 1:47.370 lap", [107.37]),
    ("His best was 1:47.370.", [107.37]),  # a lap time ending a sentence
    ("full throttle for 65.2% of the lap", [65.2]),
    ("11,197 rpm in 8th", [11197.0]),
    ("−0.4 s and +12 km/h", [-0.4, 12.0]),
])
def test_numbers_are_extracted_with_lap_times_in_seconds(text, values):
    assert [n.value for n in extract_numbers(text) if not n.identifier] == pytest.approx(values)  # "8th" is a gear


def test_an_answer_built_from_tool_numbers_is_verified():
    answer = ("**Observed:** on lap 28, VER (car 3) lost 0.365 s to RUS. His 1:47.370 included braking for Turn 1 "
              "at 1,150 m with a minimum of 96.4 km/h; full throttle for 65.2% of the lap, 11,197 rpm in 8th and a top "
              "speed of 334 km/h. Braking points are only resolvable to about 22.4 m. Laps 28-30 were clean in 2026.")
    grounding = check(answer, RESULTS, CONTEXT)
    assert grounding.verified and grounding.unverified_numbers == []
    assert grounding.checked >= 8


def test_rounding_to_fewer_decimals_still_matches():
    assert check("about 0.4 s, near 96 km/h, roughly 65%", RESULTS, CONTEXT).verified


def test_numbers_the_tools_never_returned_are_flagged():
    grounding = check("VER lost 0.52 s and braked 18 m later, at 312 km/h.", RESULTS, CONTEXT)
    assert not grounding.verified and grounding.unverified_numbers == ["0.52 s", "18 m", "312 km/h"]


def test_identifiers_are_not_claims():
    answer = "Lap 28, laps 29 and 30, L31, Turn 7, T15, Zone 3, car 63, #16, P2 in 2026."
    assert check(answer, [], CONTEXT).verified


def test_an_answer_without_numbers_is_trivially_verified():
    grounding = check("VER braked earlier than RUS into the first corner.", RESULTS, CONTEXT)
    assert grounding.verified and grounding.checked == 0
