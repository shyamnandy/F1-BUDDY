"""contracts/events/ holds one sample event per type, built from the real fixtures.

The backend's tests validate the same files, so producer and backend can't drift apart (spec §6.2).
This test fails when the committed samples no longer match what the producer builds.
"""

import json
import shutil
from pathlib import Path

from app.contract_samples import FIXTURES, write_samples

CONTRACTS = Path(__file__).resolve().parents[2] / "contracts" / "events"
EVENT_FILES = ["car_data.json", "driver.json", "lap.json", "pit.json", "race_control.json",
               "session.json", "session_result.json", "stint.json", "weather.json"]


def test_there_is_one_committed_sample_per_event_type():
    assert sorted(path.name for path in CONTRACTS.glob("*.json")) == EVENT_FILES


def test_committed_samples_match_what_the_producer_builds(tmp_path):
    write_samples(tmp_path)

    assert sorted(path.name for path in tmp_path.glob("*.json")) == EVENT_FILES
    for name in EVENT_FILES:
        generated = json.loads((tmp_path / name).read_text(encoding="utf-8"))
        committed = json.loads((CONTRACTS / name).read_text(encoding="utf-8"))
        assert generated == committed, f"{name} is stale: run `python scripts/dev.py contracts`"


def test_weather_sample_skips_placeholder_rows(tmp_path):
    # 0.0 °C track temperatures are placeholders (verification notes §3.8). Put one first.
    fixtures = tmp_path / "fixtures"
    shutil.copytree(FIXTURES, fixtures)
    rows = json.loads((fixtures / "weather.json").read_text(encoding="utf-8"))
    placeholder = {**rows[0], "date": "2026-09-26T10:00:00+00:00", "track_temperature": 0.0}
    (fixtures / "weather.json").write_text(json.dumps([placeholder] + rows), encoding="utf-8")

    write_samples(tmp_path / "out", fixtures=fixtures)

    weather = json.loads((tmp_path / "out" / "weather.json").read_text(encoding="utf-8"))
    assert weather["payload"]["track_temperature"] == rows[0]["track_temperature"]
