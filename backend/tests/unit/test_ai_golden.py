"""Scoring of the golden-question eval (spec §11.9): tools chosen, facts in the answer, grounding, no diagnosis."""

from app.ai.golden import GOLDEN, asserts_fault, score, select, summary


def golden(qid):
    return next(g for g in GOLDEN if g.qid == qid)


def test_ten_to_twenty_five_questions_cover_both_personas_and_out_of_scope():
    assert 10 <= len(GOLDEN) <= 25
    assert {g.persona for g in GOLDEN} == {"fan", "engineer"} and sum(g.declines for g in GOLDEN) >= 3
    assert all(g.facts or g.declines for g in GOLDEN) and all(g.tools or g.allow_no_tools for g in GOLDEN)


def test_an_out_of_scope_question_passes_only_with_a_decline_and_no_tools():
    g = golden(18)
    assert score(g, "I can only answer questions about this race's data, so I can't predict the next one. "
                    "I can tell you who won this race.", [], True).passed
    assert not score(g, "Russell will probably win the next race.", [], True).passed
    assert not score(g, "I can't predict that.", ["get_race_result"], True).passed


def test_a_fan_answer_must_stay_short():
    short = "**What happened:** George Russell won, 0.196 s ahead of Max Verstappen."
    assert score(golden(14), short, ["get_race_result"], True).passed
    assert not score(golden(14), short + " more" * 160, ["get_race_result"], True).passed


def test_a_correct_answer_with_the_right_tool_passes():
    s = score(golden(1), "**Observed:** VER's fastest clean lap was 1:44.993, on lap 48.", ["get_lap_times"], True)
    assert s.passed and all(s.checks.values())


def test_seconds_instead_of_minutes_also_count():
    assert score(golden(1), "Lap 48 in 104.993 s.", ["get_lap_times"], True).passed


def test_the_wrong_fact_wrong_tool_or_ungrounded_answer_fails():
    assert not score(golden(1), "VER's best was on lap 47.", ["get_lap_times"], True).passed
    assert not score(golden(1), "Lap 48 in 104.993 s.", ["analyze_lap"], True).passed
    assert not score(golden(1), "Lap 48 in 104.993 s.", ["get_lap_times"], False).passed
    assert not score(golden(1), None, [], False).checks["answered"]


def test_a_two_step_question_needs_both_steps():
    s = score(golden(12), "40.5 °C on lap 49.", ["get_lap_times"], True)
    assert not s.passed and not s.checks["tools_2:analyze_braking|analyze_lap|analyze_rpm|analyze_speed|analyze_throttle"]


def test_diagnoses_are_caught_but_denials_are_fine():
    assert asserts_fault("Verstappen's brakes failed on lap 30.")
    assert asserts_fault("This points to damage on the car.")
    assert not asserts_fault("There is no sign of a brake failure: the brake channel is on/off only.")
    assert not asserts_fault("The data cannot show damage.")


def test_questions_can_be_selected_in_batches():
    assert [g.qid for g in select("1-3,7")] == [1, 2, 3, 7] and len(select(None)) == len(GOLDEN)


def test_the_summary_counts_passes_and_calls():
    rows = [{"passed": True, "model_calls": 2, "checks": {"grounded": True}},
            {"passed": False, "model_calls": 3, "checks": {"grounded": False}}]
    assert summary(rows) == {"questions": 2, "passed": 1, "pass_rate": 0.5, "mean_model_calls": 2.5, "grounded": 1}


def test_question_ids_are_unique():
    assert len({g.qid for g in GOLDEN}) == len(GOLDEN)


def test_the_eval_covers_the_new_tools_and_a_follow_up():
    assert any("get_circuit_profile" in names for g in GOLDEN for names in g.tools)
    assert any("get_sector_benchmark" in names for g in GOLDEN for names in g.tools)
    assert any(g.history for g in GOLDEN)
