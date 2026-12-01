import re

from app.ai.examples import EXAMPLES


def test_each_persona_features_one_question_per_segment_for_any_session():
    assert (len(EXAMPLES["fan"]), len(EXAMPLES["engineer"])) == (6, 7)
    for items in EXAMPLES.values():
        assert len({e.segment for e in items}) == len(items)
        assert all(len(e.question) <= 120 and e.question[-1] in "?." for e in items)
    assert not any(re.search(r"Verstappen|Russell|Hamilton|Leclerc", e.question) for v in EXAMPLES.values() for e in v)
