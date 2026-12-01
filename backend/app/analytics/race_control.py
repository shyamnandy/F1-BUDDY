"""Race-control message kinds and the cars a message names, for the assistant's get_race_control tool."""

from __future__ import annotations

import re
from typing import Any

CAR_IN_TEXT = re.compile(r"\b(\d{1,2}) \([A-Z]{3}\)")


def message_kind(m: dict[str, Any]) -> str:
    """safety_car, penalties, track_limits, investigations, flags or other; the first rule that matches wins."""
    text = (m.get("message") or "").upper()
    if m.get("category") == "SafetyCar":
        return "safety_car"
    if "PENALTY" in text:
        return "penalties"
    if "DELETED" in text:
        return "track_limits"
    if "INCIDENT" in text:
        return "investigations"
    if m.get("category") == "Flag":
        return "flags"
    return "other"


def cars_in(m: dict[str, Any]) -> set[int]:
    """The car numbers a message concerns: its driver column plus every 'NN (ABC)' in the text."""
    cars = {int(n) for n in CAR_IN_TEXT.findall(m.get("message") or "")}
    if m.get("driver_number") is not None:
        cars.add(m["driver_number"])
    return cars
