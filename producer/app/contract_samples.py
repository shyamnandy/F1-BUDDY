"""Build contracts/events/<event_type>.json: one sample event per type, from the recorded fixtures.

    python -m app.contract_samples          (or: python scripts/dev.py contracts)

Producer and backend tests both read these files (spec §6.2).
"""

from __future__ import annotations

import json
import sys
import uuid
from pathlib import Path
from typing import Any

from app.events import EventType, build_event

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = ROOT / "fixtures" / "openf1" / "11377"
CONTRACTS = ROOT / "contracts" / "events"

# Fixed values so the samples are reproducible.
SAMPLE_PRODUCER_ID = "contract-samples"
SAMPLE_REPLAY_ID = uuid.UUID("00000000-0000-4000-8000-000000000001")
SAMPLE_INGESTED_AT = "2026-11-29T00:00:00+00:00"


def pick_records(fixtures: Path) -> dict[EventType, dict[str, Any]]:
    def load(name: str) -> list[dict[str, Any]]:
        return json.loads((fixtures / name).read_text(encoding="utf-8"))

    return {
        EventType.CAR_DATA: load("car_data_3.json")[0],
        EventType.SESSION: load("sessions.json")[0],
        EventType.DRIVER: next(d for d in load("drivers.json") if d["driver_number"] == 3),
        EventType.LAP: next(l for l in load("laps.json") if l["driver_number"] == 3 and l["lap_number"] == 28),
        EventType.STINT: next(s for s in load("stints.json") if s["driver_number"] == 3),
        EventType.PIT: next(p for p in load("pit.json") if p["driver_number"] == 63 and p["lap_number"] == 31),
        EventType.RACE_CONTROL: next(m for m in load("race_control.json") if m["message"] == "SAFETY CAR DEPLOYED"),
        # Skip the 0.0 °C placeholder rows (verification notes §3.8).
        EventType.WEATHER: next(w for w in load("weather.json") if w["track_temperature"]),
        EventType.SESSION_RESULT: next(r for r in load("session_result.json") if r["driver_number"] == 3),
    }


def write_samples(out_dir: Path, fixtures: Path = FIXTURES) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for event_type, record in pick_records(fixtures).items():
        event = build_event(event_type, record, producer_id=SAMPLE_PRODUCER_ID,
                            replay_id=SAMPLE_REPLAY_ID, ingested_at=SAMPLE_INGESTED_AT)
        path = out_dir / f"{event_type.value}.json"
        path.write_text(json.dumps(event.model_dump(mode="json"), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        written.append(path)
    return written


if __name__ == "__main__":
    for written_path in write_samples(CONTRACTS):
        print(f"wrote {written_path.relative_to(ROOT)}")
    sys.exit(0)
