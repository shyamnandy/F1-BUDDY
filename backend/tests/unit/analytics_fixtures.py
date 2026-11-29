"""Real recorded OpenF1 data for the analytics unit tests (no database needed)."""

import json
from datetime import datetime
from pathlib import Path

FIXTURES = Path(__file__).resolve().parents[3] / "fixtures" / "openf1"


def load(session_key, name):
    return json.loads((FIXTURES / str(session_key) / name).read_text(encoding="utf-8"))


def ts(text):
    return datetime.fromisoformat(text)
