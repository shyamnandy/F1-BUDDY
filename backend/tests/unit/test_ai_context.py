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


# ------------------------------------------------------------------ live mode: the context cut at lap N (§7.4)

from datetime import timedelta  # noqa: E402

from app.ai.context import AiContext, cached_cut_context, cut_ai_context  # noqa: E402
from app.ai.tools.base import ToolEnv, require_lap  # noqa: E402
from app.analytics.laps import Completeness, LapClass  # noqa: E402
from app.analytics.race_periods import RacePeriod  # noqa: E402
from app.services import session_cache  # noqa: E402
from test_cutoff import LAP_S, START, TOTAL  # noqa: E402
from test_cutoff import context as session_context  # noqa: E402


def _at(lap: float):
    return START + timedelta(seconds=lap * LAP_S)


def full_ai() -> AiContext:
    analytics = session_context()
    ok = Completeness(100, 3.7, 0.3, True)
    classes = [LapClass(l["driver_number"], l["lap_number"], l["lap_duration"], l["lap_number"] > 1,
                        [] if l["lap_number"] > 1 else ["lap_1"], [], ok) for l in analytics.laps]
    windows = {(l["driver_number"], l["lap_number"]): (_at(l["lap_number"] - 1), _at(l["lap_number"]))
               for l in analytics.laps}
    periods = [RacePeriod("VSC", _at(1.5), _at(2.5), 2, 3), RacePeriod("SC", _at(6.5), _at(11.5), 7, 12),
               RacePeriod("SC", _at(15.5), _at(17.5), 16, 18)]
    return AiContext({"session_key": 7, "year": 2026}, analytics, classes, periods, windows, ROSTER,
                     [(1, "ONE", "One"), (2, "TWO", "Two"), (3, "TRE", "Three")])


def test_the_cut_context_has_no_lap_after_the_cut():
    cut = cut_ai_context(full_ai(), 9)
    assert cut.classes and max(c.lap_number for c in cut.classes) == 9
    assert max(lap for _, lap in cut.windows) == 9
    assert max(l["lap_number"] for l in cut.analytics.laps) == 9


def test_periods_after_the_cut_are_dropped_and_a_running_one_is_still_open():
    cut = cut_ai_context(full_ai(), 9)
    # A running period has no end yet, as derive_race_periods gives it: end_lap 9 would read as "ended on lap 9".
    assert [(p.period_type, p.start_lap, p.end_lap) for p in cut.periods] == [("VSC", 2, 3), ("SC", 7, None)]
    assert cut.periods[0].end is not None and cut.periods[1].end is None


def test_a_period_starting_after_the_leaders_lap_end_is_dropped_whatever_its_lap_number():
    ai = full_ai()
    ai.periods.append(RacePeriod("VSC", _at(9) + timedelta(seconds=5), _at(9.8), 9, 9))  # labelled lap 9, after it
    assert [(p.period_type, p.start_lap) for p in cut_ai_context(ai, 9).periods] == [("VSC", 2), ("SC", 7)]


def test_the_cut_context_has_no_podium_and_keeps_the_race_length():
    full = full_ai()
    cut = cut_ai_context(full, 9)
    assert cut.podium == [] and cut.lap_count == TOTAL == full.lap_count
    assert full.podium and len(full.classes) == 2 * TOTAL  # the full context is untouched


def test_laps_are_classified_again_with_what_was_known_at_the_cut():
    cut = cut_ai_context(full_ai(), 9)
    lap8 = next(c for c in cut.classes if c.driver_number == 1 and c.lap_number == 8)
    assert "in_lap" in lap8.reasons  # the pit on lap 8 still counts
    lap9 = next(c for c in cut.classes if c.driver_number == 1 and c.lap_number == 9)
    assert any(r.startswith("race_period:SC") for r in lap9.reasons)


def test_a_cut_at_the_last_lap_is_the_full_context():
    full = full_ai()
    assert cut_ai_context(full, TOTAL) is full


def test_the_cut_context_is_cached_per_session_and_lap(monkeypatch):
    session_cache.clear()
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: (1,))
    full = full_ai()
    first, hit = cached_cut_context(None, full, 9)
    assert hit is False and cached_cut_context(None, full, 9) == (first, True)
    assert cached_cut_context(None, full, 10)[1] is False
    session_cache.clear()


def test_a_lap_after_the_cutoff_is_refused_with_where_the_race_is():
    env = ToolEnv(None, cut_ai_context(full_ai(), 9), cutoff_lap=9)
    require_lap(env, 9)
    with pytest.raises(ValueError, match=r"^Lap 12 hasn't been run yet; the race is at lap 9 of 20\.$"):
        require_lap(env, 12)
    require_lap(ToolEnv(None, full_ai()), 18)  # no cutoff: anything goes


def live_fake_ai():
    ai = fake_ai()
    ai.lap_count = 51
    ai.podium = [(1, "RUS", "George Russell")]
    return ai


def test_a_live_context_says_the_race_is_still_running_and_how_to_answer():
    text = context_block(live_fake_ai(), cutoff_lap=9)
    assert "This is lap 9 of 51 and the race is still running." in text
    assert "You only have data up to the end of lap 9." in text
    assert "Never state or guess what happens later or the final result." in text
    assert "Start the answer with 'As of lap 9 of 51'." in text
    assert "Official podium" not in text


def test_a_safety_car_still_out_at_the_cut_is_described_as_running():
    ai = live_fake_ai()
    ai.periods = [RacePeriod("SC", _at(6.5), None, 7, None)]
    assert "Safety Car from lap 7, still out at lap 9" in context_block(ai, cutoff_lap=9)


def test_without_a_cutoff_the_context_is_unchanged():
    assert "still running" not in context_block(live_fake_ai())
    assert "Official podium" in context_block(live_fake_ai())
