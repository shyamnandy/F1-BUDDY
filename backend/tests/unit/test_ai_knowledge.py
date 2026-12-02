"""Curated domain knowledge (spec §11.4a): one short Markdown topic per file, returned by lookup_knowledge."""

import re

import pytest
from pydantic import ValidationError

from app.ai.knowledge import TOPICS, KnowledgeArgs, load_topic, lookup_knowledge

EXPECTED = {"tyres", "race_control", "vehicle_dynamics", "weather_and_track", "pit_strategy", "regulations_2026",
            "data_limitations", "classification_and_penalties", "glossary"}


def test_the_nine_topics_exist():
    assert set(TOPICS) == EXPECTED


@pytest.mark.parametrize("topic", sorted(EXPECTED))
def test_each_topic_names_its_season_review_date_and_sources(topic):
    t = load_topic(topic)
    assert t.season == "2026" and re.fullmatch(r"\d{4}-\d{2}-\d{2}", t.last_reviewed)
    assert t.sources and all(len(s) > 10 for s in t.sources)
    assert t.title and t.text.strip()


@pytest.mark.parametrize("topic", sorted(EXPECTED))
def test_each_topic_stays_under_about_800_tokens(topic):
    text = load_topic(topic).text
    assert len(text) / 4 < 800 and len(text.split()) * 1.35 < 800


@pytest.mark.parametrize("topic", sorted(EXPECTED))
def test_no_topic_contains_a_number_that_could_pass_for_a_measurement(topic):
    # Years ("the 2026 rules") and names (OpenF1, F1, V6, Formula 1) are fine; any other digit could be quoted
    # back as if it were measured.
    without_years = re.sub(r"\b(19|20)\d{2}\b|\b(OpenF1|F1|V6|Formula 1)\b", "", load_topic(topic).text)
    assert not re.search(r"\d", without_years), re.findall(r".{0,30}\d.{0,30}", without_years)


def test_lookup_returns_the_topic_marked_as_context_not_evidence():
    result = lookup_knowledge(KnowledgeArgs(topic="tyres"))
    assert result["topic"] == "tyres" and result["season"] == "2026"
    assert "context, not a measurement" in result["note"]
    assert result["text"] == load_topic("tyres").text and result["sources"]


def test_an_unknown_topic_is_rejected():
    with pytest.raises(ValidationError):
        KnowledgeArgs(topic="engine_maps")
