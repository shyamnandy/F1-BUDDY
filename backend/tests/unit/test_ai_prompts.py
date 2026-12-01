"""The assistant's system prompts (spec §11.5, Phase 8 design §5.1): shared rules, one answer style per persona."""

import pytest

from app.ai.prompts import ANSWER_VERSION, system_prompt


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


def test_the_answer_version_moved_on_for_personas():
    assert ANSWER_VERSION == "3"
