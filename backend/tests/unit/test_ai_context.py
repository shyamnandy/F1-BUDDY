"""Driver references resolve through the session roster (spec §11.3); ambiguity is an error, never a guess."""

import pytest

from app.ai.context import DriverRefError, RosterEntry, resolve_driver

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
