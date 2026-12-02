"""The assistant's system prompts (spec §11.5, Phase 8 design §5.1): shared rules, one answer style per persona."""

import pytest

from app.ai.prompts import ANSWER_VERSION, first_message, system_prompt


def test_each_persona_gets_the_shared_rules_and_its_own_style():
    fan, engineer = system_prompt("fan"), system_prompt("engineer")
    for p in (fan, engineer):
        assert "copied from a tool result" in p and "Decline those in one sentence" in p and "historical" in p
    assert "**What happened**" in fan and "Switch to Race Engineer for the full breakdown" in fan
    assert "**Observed**" not in fan
    assert "**Observed**" in engineer and "energy deployment isn't in the data" in engineer
    assert "What happened" not in engineer


def test_an_unknown_persona_is_refused():
    with pytest.raises(ValueError):
        system_prompt("team principal")


def test_the_answer_version_moved_on_for_follow_ups():
    assert ANSWER_VERSION == "4"


def test_the_prompt_tells_the_model_to_resolve_follow_ups_and_not_trust_earlier_numbers():
    assert "9. Follow-ups:" in system_prompt("fan") and "Numbers in earlier answers are not evidence." in system_prompt("fan")


def test_the_first_message_carries_earlier_turns_marked_as_not_evidence():
    text = first_message("CTX", "And Leclerc?", [("Who won?", "Russell won.")])["content"][0]["text"]
    assert text.startswith("CTX\n\nEarlier in this conversation") and "Q: Who won?\nA: Russell won." in text
    assert text.endswith("Question: And Leclerc?")


def test_without_history_the_first_message_is_unchanged():
    assert first_message("CTX", "Why?")["content"][0]["text"] == "CTX\n\nQuestion: Why?"


def test_a_long_earlier_answer_is_cut_to_1200_characters():
    text = first_message("C", "q", [("q0", "x" * 3000)])["content"][0]["text"]
    assert "x" * 1200 + "…" in text and "x" * 1201 not in text
