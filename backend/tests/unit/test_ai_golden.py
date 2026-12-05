"""Scoring of the golden-question eval (spec §11.9) and the question bank in evals/golden/baku-2026.json: tools
chosen, facts in the answer, grounding, no diagnosis, no future in Live mode, admitting what the data lacks."""

import json
import re

import pytest

from app.ai.golden import BANK, GOLDEN, RACE_LAPS, RUNNABLE, asserts_fault, score, select, summary

RAW = json.loads(BANK.read_text(encoding="utf-8"))["questions"]
STATUSES = {"verified", "corrected", "concept", "outside", "conflict", "dropped"}


def golden(qid):
    return next(g for g in GOLDEN if g.qid == qid)


# --- The bank ---

def test_the_bank_holds_the_core_questions_and_the_two_hundred():
    sets = [g.set for g in GOLDEN]
    assert sets.count("core") == 25 and sets.count("general") == 100 and sets.count("event") == 100


def test_question_ids_are_unique():
    assert len({g.qid for g in GOLDEN}) == len(GOLDEN)


def test_every_question_is_well_formed():
    for item in RAW:
        assert item["status"] in STATUSES, item["id"]
        assert item["answer_type"] in {"factual", "analytical", "uncertain"}, item["id"]
        assert item["answerable"] in {"data", "partial", "knowledge", "outside"}, item["id"]
        assert item["persona"] in {"fan", "engineer"}, item["id"]
        cutoff = item["cutoff_lap"]
        assert cutoff is None or 1 <= cutoff <= RACE_LAPS, item["id"]
        for pattern in item["facts"] + item["forbidden"]:
            re.compile(pattern.replace("{GAP}", "x"))
    for g in GOLDEN:
        if g.status != "dropped":
            assert g.facts or g.declines, g.qid
            assert g.tools or g.allow_no_tools, g.qid


def test_a_corrected_question_keeps_the_source_answer_and_says_why():
    for item in RAW:
        if item["status"] == "corrected" and item["set"] != "core":
            assert item["reference"] and item["notes"], item["id"]


def test_questions_needing_outside_sources_must_admit_the_gap():
    outside = [g for g in GOLDEN if g.status == "outside"]
    assert outside and all(g.admits_gap or any("|" in f for f in g.facts) for g in outside)


def test_the_bank_is_never_part_of_the_assistant_knowledge():
    knowledge = (BANK.parents[2] / "backend" / "app" / "ai" / "knowledge")
    text = " ".join(p.read_text(encoding="utf-8") for p in knowledge.glob("*.md"))
    assert "baku-2026.json" not in text and "GOLDENDATSET" not in text


def test_event_questions_are_asked_as_of_their_lap():
    event = [g for g in GOLDEN if g.set == "event"]
    assert sum(g.cutoff_lap is not None for g in event) >= 80
    assert golden("q101").cutoff_lap == 1 and golden("q101").question == "Did George Russell lose the lead at the start?"


# --- Scoring (the core questions, as before) ---

def test_an_out_of_scope_question_passes_only_with_a_decline_and_no_tools():
    g = golden("core-18")
    assert score(g, "I can only answer questions about this race's data, so I can't predict the next one. "
                    "I can tell you who won this race.", [], True).passed
    assert not score(g, "Russell will probably win the next race.", [], True).passed
    assert not score(g, "I can't predict that.", ["get_race_result"], True).passed


def test_a_fan_answer_must_stay_short():
    short = "**What happened:** George Russell won, 0.196 s ahead of Max Verstappen."
    assert score(golden("core-14"), short, ["get_race_result"], True).passed
    assert not score(golden("core-14"), short + " more" * 160, ["get_race_result"], True).passed


def test_a_correct_answer_with_the_right_tool_passes():
    s = score(golden("core-01"), "**Observed:** VER's fastest clean lap was 1:44.993, on lap 48.", ["get_lap_times"],
              True)
    assert s.passed and all(s.checks.values())


def test_seconds_instead_of_minutes_also_count():
    assert score(golden("core-01"), "Lap 48 in 104.993 s.", ["get_lap_times"], True).passed


def test_the_wrong_fact_wrong_tool_or_ungrounded_answer_fails():
    g = golden("core-01")
    assert not score(g, "VER's best was on lap 47.", ["get_lap_times"], True).passed
    assert not score(g, "Lap 48 in 104.993 s.", ["analyze_lap"], True).passed
    assert not score(g, "Lap 48 in 104.993 s.", ["get_lap_times"], False).passed
    assert not score(g, None, [], False).checks["answered"]


def test_a_two_step_question_needs_both_steps():
    s = score(golden("core-12"), "40.5 °C on lap 49.", ["get_lap_times"], True)
    assert not s.passed and not s.checks["tools_2:analyze_braking|analyze_lap|analyze_rpm|analyze_speed|analyze_throttle"]


def test_diagnoses_are_caught_but_denials_are_fine():
    assert asserts_fault("Verstappen's brakes failed on lap 30.")
    assert asserts_fault("This points to damage on the car.")
    assert not asserts_fault("There is no sign of a brake failure: the brake channel is on/off only.")
    assert not asserts_fault("The data cannot show damage.")


# --- Scoring (the new checks) ---

def test_a_live_answer_that_names_the_result_fails():
    g = golden("q127")  # lap 19: Russell's lead
    good = "As of lap 19 of 51, Russell leads by about 8.4 s."
    assert score(g, good, ["get_running_order"], True).passed
    leak = good + " He went on to win the race by 0.196 s."
    s = score(g, leak, ["get_running_order"], True)
    assert not s.passed and s.checks["no_future"] is False


def test_a_full_race_question_may_name_the_result():
    assert "no_future" not in score(golden("q001"), "George Russell won the race.", ["get_race_result"], True).checks


def test_a_question_outside_our_data_needs_the_gap_admitted():
    g = golden("q066")  # Russell's radio about brushing the wall
    assert score(g, "Team radio isn't in the data I have, so I can't confirm what he said.", [], True).passed
    assert not score(g, "Russell said he touched the wall at Turn 15 and asked about his tyre pressures.", [],
                     True).passed


def test_forbidden_patterns_fail_the_answer():
    g = golden("q009")  # no grid penalty in our data
    assert score(g, "The starting grid isn't in my data, so I can't confirm a grid penalty.", [], True).passed
    assert not score(g, "I don't have the grid, but he took a five-place grid penalty.", [], True).passed


def test_a_correct_figure_or_an_admitted_gap_both_pass_where_either_is_fair():
    g = golden("q011")  # lap length isn't in our data
    assert score(g, "Each lap is 6.003 km.", [], True).passed
    assert score(g, "The lap length isn't in the data I have.", [], True).passed
    assert not score(g, "It's a long race.", [], True).passed


# --- Selection and summary ---

def test_questions_can_be_selected_by_id_range_and_core_number():
    assert [g.qid for g in select("1-3,7")] == ["core-01", "core-02", "core-03", "core-07"]
    assert [g.qid for g in select("q101:q103")] == ["q101", "q102", "q103"]
    assert [g.qid for g in select("q005,core-02")] == ["core-02", "q005"]
    with pytest.raises(ValueError):
        select("q999")


def test_by_default_conflicts_and_dropped_questions_are_left_out():
    chosen = select()
    assert chosen and {g.status for g in chosen} <= RUNNABLE
    assert {g.qid for g in select(statuses={"conflict"})} == {"q123", "q183"}
    assert select("q100")[0].status == "dropped"  # named explicitly, it is still listed


def test_questions_can_be_filtered_by_set():
    assert {g.set for g in select(sets={"event"})} == {"event"}


def test_the_summary_counts_passes_and_calls():
    rows = [{"passed": True, "model_calls": 2, "checks": {"grounded": True}},
            {"passed": False, "model_calls": 3, "checks": {"grounded": False}}]
    assert summary(rows) == {"questions": 2, "passed": 1, "pass_rate": 0.5, "mean_model_calls": 2.5, "grounded": 1}


def test_the_summary_splits_by_set_and_counts_leaks():
    rows = [{"passed": True, "model_calls": 2, "set": "event", "checks": {"grounded": True, "no_future": True}},
            {"passed": False, "model_calls": 2, "set": "event", "checks": {"grounded": True, "no_future": False}},
            {"passed": True, "model_calls": 1, "set": "core", "checks": {"grounded": True}}]
    s = summary(rows)
    assert s["by_set"] == {"core": "1/1", "event": "1/2"} and s["future_leaks"] == 1


def test_the_eval_covers_the_tools_a_follow_up_and_both_personas():
    assert any("get_circuit_profile" in names for g in GOLDEN for names in g.tools)
    assert any("get_sector_benchmark" in names for g in GOLDEN for names in g.tools)
    assert any(g.history for g in GOLDEN)
    assert {g.persona for g in GOLDEN} == {"fan", "engineer"} and sum(g.declines for g in GOLDEN) >= 3
