"""Safety Car, VSC and red-flag periods from race-control messages (spec §9.2).

The texts are those verified in OpenF1 data (verification notes §3.7); they differ by season:
- SC: starts at "SAFETY CAR DEPLOYED"; after "SAFETY CAR IN THIS LAP" it ends at the next track-wide
  TRACK CLEAR (category Flag, flag CLEAR, scope Track), which lines up with the restart.
- VSC: the same, with the season's VSC texts. A VSC that becomes a Safety Car (or a red flag) without
  an ENDING message is closed when that happens.
- Red flag: starts at the RED flag; ends at the next "SESSION STARTED" (the restart). A TRACK CLEAR
  during the stoppage does not end it (2024 Japanese GP).
A period whose end never appears is kept open (end = None).
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any

SEASON_TEXTS: dict[int, dict[str, str]] = {
    2024: {"sc_start": "SAFETY CAR DEPLOYED", "sc_end": "SAFETY CAR IN THIS LAP",
           "vsc_start": "VIRTUAL SAFETY CAR DEPLOYED", "vsc_end": "VIRTUAL SAFETY CAR ENDING"},
    2025: {"sc_start": "SAFETY CAR DEPLOYED", "sc_end": "SAFETY CAR IN THIS LAP",
           "vsc_start": "VIRTUAL SAFETY CAR DEPLOYED", "vsc_end": "VIRTUAL SAFETY CAR ENDING"},
    2026: {"sc_start": "SAFETY CAR DEPLOYED", "sc_end": "SAFETY CAR IN THIS LAP",
           "vsc_start": "VSC DEPLOYED", "vsc_end": "VSC ENDING"},
}


@dataclass(frozen=True)
class RacePeriod:
    period_type: str  # "SC", "VSC" or "RED"
    start: datetime
    end: datetime | None
    start_lap: int | None
    end_lap: int | None


def _texts(year: int | None) -> dict[str, set[str]]:
    """The season's texts; for an unverified season, every verified variant."""
    tables = [SEASON_TEXTS[year]] if year in SEASON_TEXTS else list(SEASON_TEXTS.values())
    return {key: {table[key] for table in tables} for key in tables[0]}


def derive_race_periods(messages: list[dict[str, Any]], year: int | None) -> list[RacePeriod]:
    texts = _texts(year)
    periods: list[RacePeriod] = []
    open_: dict[str, tuple[datetime, int | None]] = {}  # type -> (start, start_lap)
    ending: set[str] = set()  # types whose ending message has been seen

    def close(kind: str, when: datetime, lap: int | None) -> None:
        start, start_lap = open_.pop(kind)
        ending.discard(kind)
        periods.append(RacePeriod(kind, start, when, start_lap, lap))

    def parse(value: Any) -> datetime:
        return value if isinstance(value, datetime) else datetime.fromisoformat(value)

    for m in sorted(messages, key=lambda m: parse(m["date"])):
        when, lap = parse(m["date"]), m.get("lap_number")
        text = (m.get("message") or "").strip().upper()
        category, flag, scope = m.get("category"), m.get("flag"), m.get("scope")
        if category == "SafetyCar":
            if text in texts["vsc_start"] and "VSC" not in open_:
                open_["VSC"] = (when, lap)
            elif text in texts["vsc_end"] and "VSC" in open_:
                ending.add("VSC")
            elif text in texts["sc_start"]:
                if "VSC" in open_:
                    close("VSC", when, lap)
                if "SC" not in open_:
                    open_["SC"] = (when, lap)
            elif text in texts["sc_end"] and "SC" in open_:
                ending.add("SC")
        elif category == "Flag" and flag == "CLEAR" and scope == "Track":
            for kind in ("VSC", "SC"):
                if kind in ending:
                    close(kind, when, lap)
        elif category == "Flag" and flag == "RED":
            for kind in ("VSC", "SC"):
                if kind in open_:
                    close(kind, when, lap)
            if "RED" not in open_:
                open_["RED"] = (when, lap)
        elif category == "SessionStatus" and text == "SESSION STARTED" and "RED" in open_:
            close("RED", when, lap)

    for kind, (start, start_lap) in open_.items():
        periods.append(RacePeriod(kind, start, None, start_lap, None))
    return sorted(periods, key=lambda p: p.start)
