"""Driver references resolve through the session roster (spec §11.3); ambiguity is an error, never a guess."""

import typing
from types import SimpleNamespace

import pytest

from app.schemas.ai import CardId
from app.ai.context import CARDS, DriverRefError, RosterEntry, context_block, resolve_driver

ROSTER = [
    RosterEntry(3, "VER", "Max VERSTAPPEN", "Max", "Verstappen", "M VERSTAPPEN", "Red Bull Racing"),
    RosterEntry(63, "RUS", "George RUSSELL", "George", "Russell", "G RUSSELL", "Mercedes"),
    RosterEntry(16, "LEC", "Charles LECLERC", "Charles", "Leclerc", "C LECLERC", "Ferrari"),
    RosterEntry(55, "SAI", "Carlos SAINZ", "Carlos", "Sainz", "C SAINZ", "Williams"),
]


@pytest.mark.parametrize("ref", [3, "3", "VER", "ver", " Verstappen ", "max verstappen", "Max", "car 3", "Driver 3",
                                 "#3", "M VERSTAPPEN"])
def test_numbers_acronyms_and_names_resolve(ref):
    assert resolve_driver(ref, ROSTER) == 3


def test_an_ambiguous_reference_asks_rather_than_guesses():
    roster = ROSTER + [RosterEntry(30, "LAW", "Liam LAWSON", "Liam", "Lawson", "L LAWSON", "Racing Bulls"),
                       RosterEntry(31, "LIA", "Liam ANDERSON", "Liam", "Anderson", "L ANDERSON", "Test")]
    with pytest.raises(DriverRefError, match="several drivers.*30 LAW.*31 LIA"):
        resolve_driver("Liam", roster)


@pytest.mark.parametrize(("ref", "message"), [("99", "No car number 99"), ("HAM", "No driver matches"),
                                              ("Verst", "No driver matches")])
def test_unknown_references_say_so(ref, message):
    with pytest.raises(DriverRefError, match=message):
        resolve_driver(ref, ROSTER)


def fake_ai():
    return SimpleNamespace(session={"session_key": 1, "year": 2026, "location": "X", "session_name": "Race"},
                           roster=ROSTER, periods=[], classes=[], analytics=SimpleNamespace(laps=[]), lap_count=50)


def test_the_card_line_names_the_card_and_what_it_shows():
    text = context_block(fake_ai(), card="positions")
    assert 'The user pressed "Ask about this" on the Positions card, which shows each driver' in text
    assert text.index("pressed") < text.index("Known limitations")


def test_no_card_means_no_card_line():
    assert "Ask about this" not in context_block(fake_ai())


def test_every_card_id_has_a_title_and_a_description():
    assert all(title and what for title, what in CARDS.values())


def test_every_card_id_has_a_card_line():
    assert set(typing.get_args(CardId)) == set(CARDS)


def test_new_card_line_names_the_card():
    text = context_block(fake_ai(), card="pace")
    assert 'The user pressed "Ask about this" on the Race pace card, which shows each driver' in text


def test_the_official_podium_line_names_the_top_three_and_nothing_else():
    ai = fake_ai()
    ai.podium = [(1, "RUS", "George Russell"), (2, "VER", "Max Verstappen"), (3, "HAD", "Isack Hadjar")]
    text = context_block(ai)
    assert "Official podium: 1 RUS George Russell, 2 VER Max Verstappen, 3 HAD Isack Hadjar." in text
    assert text.index("Official podium") < text.index("Known limitations")


def test_no_classification_means_no_podium_line():
    assert "Official podium" not in context_block(fake_ai())
    ai = fake_ai()
    ai.podium = []
    assert "Official podium" not in context_block(ai)
