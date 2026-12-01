"""Normalisation (spec §5, verification notes §3.3).

Records keep their raw values; missing fields become null (never 0). Odd values are counted
and logged as flags, never clamped or dropped. Analytics later treat placeholders as missing.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

# Fields each event type should carry; absent ones are filled with None.
EXPECTED_FIELDS: dict[str, tuple[str, ...]] = {
    "car_data": ("date", "session_key", "meeting_key", "driver_number", "brake", "drs", "n_gear", "rpm", "speed", "throttle"),
    "session": ("session_key", "meeting_key", "session_name", "session_type", "date_start", "date_end", "year",
                "location", "country_name", "circuit_key", "circuit_short_name", "gmt_offset"),
    "driver": ("session_key", "meeting_key", "driver_number", "name_acronym", "full_name", "broadcast_name",
               "first_name", "last_name", "team_name", "team_colour", "headshot_url"),
    "lap": ("session_key", "meeting_key", "driver_number", "lap_number", "date_start", "lap_duration",
            "duration_sector_1", "duration_sector_2", "duration_sector_3", "i1_speed", "i2_speed", "st_speed",
            "is_pit_out_lap"),
    "stint": ("session_key", "meeting_key", "driver_number", "stint_number", "compound", "lap_start", "lap_end",
              "tyre_age_at_start"),
    "pit": ("session_key", "meeting_key", "driver_number", "date", "lap_number", "lane_duration", "stop_duration"),
    "race_control": ("session_key", "meeting_key", "date", "category", "flag", "scope", "sector", "driver_number",
                     "lap_number", "message"),
    "weather": ("session_key", "meeting_key", "date", "air_temperature", "track_temperature", "humidity",
                "pressure", "rainfall", "wind_direction", "wind_speed"),
    "session_result": ("session_key", "meeting_key", "driver_number", "position", "number_of_laps", "points", "dnf",
                       "dns", "dsq", "duration", "gap_to_leader"),
}

PLACEHOLDER = 104  # brake/throttle value meaning "no valid reading"
CAR_RANGES = {"speed": (0, 400), "rpm": (0, 16000), "n_gear": (0, 8), "throttle": (0, 100)}


def parse_timestamp(value: str) -> datetime:
    """OpenF1 timestamp -> aware UTC datetime, keeping microseconds. Fractional seconds may be absent."""
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError(f"timestamp has no timezone: {value!r}")
    return parsed.astimezone(timezone.utc)


def fill_missing(event_type: str, record: dict[str, Any]) -> dict[str, Any]:
    """A copy of `record` with every expected field present (None if absent)."""
    filled = dict(record)
    for field in EXPECTED_FIELDS[event_type]:
        filled.setdefault(field, None)
    return filled


def quality_flags(event_type: str, record: dict[str, Any]) -> set[str]:
    flags: set[str] = set()
    if event_type == "car_data":
        for field in ("brake", "throttle"):
            if record.get(field) == PLACEHOLDER:
                flags.add(f"{field}_placeholder")
        brake = record.get("brake")
        if brake is not None and brake not in (0, 100, PLACEHOLDER):
            flags.add("brake_out_of_range")
        for field, (low, high) in CAR_RANGES.items():
            value = record.get(field)
            if value is not None and not low <= value <= high and not (field == "throttle" and value == PLACEHOLDER):
                flags.add(f"{field}_out_of_range")
    elif event_type == "weather" and record.get("track_temperature") == 0:
        flags.add("track_temperature_placeholder")
    return flags
