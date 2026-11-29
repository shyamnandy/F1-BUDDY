"""Driver comparison (spec §9.6): which laps, where time is lost or gained, and what the data can't say."""

from __future__ import annotations

import math
import statistics
from dataclasses import dataclass
from datetime import datetime
from typing import Any

import numpy as np

from app.analytics.corners import SOURCE_NOTE, Corner, label_zones
from app.analytics.distance import align, braking_zones, build_trace, segment_deltas, segments
from app.analytics.laps import LapClass
from app.analytics.metrics import full_throttle_share, zone_metrics
from app.analytics.race_periods import RacePeriod

MODES = ("fastest_clean", "same_lap", "median_clean")


@dataclass
class LapInput:
    driver_number: int
    acronym: str | None
    lap: dict[str, Any]  # laps row; date_start as datetime
    samples: list[dict[str, Any]]  # telemetry rows; date as datetime
    classification: LapClass | None
    conditions: dict[str, Any]


def _when(value: Any) -> datetime:
    return value if isinstance(value, datetime) else datetime.fromisoformat(value)


def lap_conditions(lap_number: int, lap_start: datetime, stints: list[dict[str, Any]],
                   weather: list[dict[str, Any]]) -> dict[str, Any]:
    """Compound and tyre age (laps) from stints; track temperature from the last reading before the lap began."""
    stint = next((s for s in stints if s.get("lap_start") is not None
                  and s["lap_start"] <= lap_number <= (s.get("lap_end") or 10**6)), None)
    age = None
    if stint and stint.get("tyre_age_at_start") is not None:
        age = stint["tyre_age_at_start"] + lap_number - stint["lap_start"]
    readings = [w for w in weather if _when(w["date"]) <= lap_start and w.get("track_temperature")]  # 0.0 = placeholder
    latest = max(readings, key=lambda w: _when(w["date"]), default=None)
    return {"compound": stint.get("compound") if stint else None, "tyre_age_laps": age,
            "track_temperature_c": latest["track_temperature"] if latest else None}


def select_laps(a: list[LapClass], b: list[LapClass], mode: str, laps: str | None) -> tuple[int, int, str]:
    def clean(classes: list[LapClass]) -> list[LapClass]:
        return [c for c in classes if c.clean and c.lap_duration is not None]

    if mode == "fastest_clean":
        ca, cb = clean(a), clean(b)
        if not ca or not cb:
            raise ValueError("One of the drivers has no clean lap with complete telemetry to compare.")
        la, lb = min(ca, key=lambda c: c.lap_duration), min(cb, key=lambda c: c.lap_duration)
        return la.lap_number, lb.lap_number, "each driver's fastest clean lap"
    if mode == "same_lap":
        if laps is None or not laps.strip().isdigit():
            raise ValueError("same_lap needs one lap number, for example laps=28.")
        number = int(laps)
        if number not in {c.lap_number for c in a} or number not in {c.lap_number for c in b}:
            raise ValueError(f"Lap {number} isn't in the data for both drivers.")
        return number, number, "the same lap number for both drivers (similar fuel load)"
    if mode == "median_clean":
        try:
            first, last = (int(x) for x in (laps or "").split("-"))
        except ValueError:
            raise ValueError("median_clean needs a lap range, for example laps=20-40.") from None
        picked = []
        for classes in (a, b):
            in_range = [c for c in clean(classes) if first <= c.lap_number <= last]
            if not in_range:
                raise ValueError(f"One of the drivers has no clean lap in laps {first}-{last}.")
            middle = statistics.median(c.lap_duration for c in in_range)
            picked.append(min(in_range, key=lambda c: (abs(c.lap_duration - middle), c.lap_number)).lap_number)
        return picked[0], picked[1], f"each driver's lap closest to their median clean lap in laps {first}-{last}"
    raise ValueError(f"mode must be one of {', '.join(MODES)}.")


def _sub(x: Any, y: Any, digits: int = 3) -> float | None:
    return None if x is None or y is None else round(x - y, digits)


def _clean_floats(values: np.ndarray, digits: int) -> list[float | None]:
    return [None if math.isnan(v) else round(float(v), digits) for v in values]


def standing_limitations(resolution_m: float) -> list[str]:
    """The caveats that apply to every lap-level result (spec §9.6, §21)."""
    return [
        f"Car data is sampled at about 3.7 Hz, so braking points less than about {resolution_m:.0f} m apart can't be told apart.",
        "Brake is on/off only: braking force can't be measured or compared.",
        "There is no fuel-load data, so lap-time differences may partly reflect fuel.",
        "Lap distance comes from integrated speed, not GPS: it is approximate and rescaled to the reference lap.",
        "Traffic isn't in the data: either lap may have been affected by other cars.",
    ]


def _limitations(a: LapInput, b: LapInput, resolution_m: float, periods: list[RacePeriod]) -> list[str]:
    notes = standing_limitations(resolution_m)
    ca, cb = a.conditions, b.conditions
    if ca.get("compound") and cb.get("compound") and ca["compound"] != cb["compound"]:
        notes.append(f"Different tyre compounds: {a.acronym} on {ca['compound']}, {b.acronym} on {cb['compound']}.")
    if ca.get("tyre_age_laps") is not None and cb.get("tyre_age_laps") is not None \
            and abs(ca["tyre_age_laps"] - cb["tyre_age_laps"]) > 3:
        notes.append(f"Different tyre ages: {a.acronym} {ca['tyre_age_laps']} laps, {b.acronym} {cb['tyre_age_laps']} laps.")
    for lap in (a, b):
        number = lap.lap["lap_number"]
        if lap.classification and not lap.classification.clean:
            notes.append(f"Lap {number} of {lap.acronym} isn't a clean lap ({', '.join(lap.classification.reasons)}).")
        for p in periods:
            if p.end_lap is not None and 0 <= number - p.end_lap <= 2:
                notes.append(f"A {p.period_type} period ended shortly before lap {number} of {lap.acronym}: "
                             "tyre and brake temperatures may still be recovering.")
    gap = abs(a.lap["lap_number"] - b.lap["lap_number"])
    if gap > 5:
        notes.append(f"The laps are {gap} laps apart: fuel load and tyre wear differ.")
    return notes


def _summary(lap: LapInput) -> dict[str, Any]:
    c = lap.classification
    return {"driver_number": lap.driver_number, "acronym": lap.acronym, "lap_number": lap.lap["lap_number"],
            "lap_duration": lap.lap["lap_duration"], "clean": c.clean if c else None,
            "reasons": c.reasons if c else [], "conditions": lap.conditions}


def compare(a: LapInput, b: LapInput, selection: str, periods: list[RacePeriod],
            corners: list[Corner] | None = None, track_length: float | None = None) -> dict[str, Any]:
    pair = align(build_trace(a.samples, a.lap["date_start"], a.lap["lap_duration"]),
                 build_trace(b.samples, b.lap["date_start"], b.lap["lap_duration"]))
    ref = pair.a if pair.reference == "a" else pair.b
    zones = label_zones(braking_zones(pair.grid, ref["speed"], ref["brake"]), corners or [], track_length, pair.length)
    parts = segment_deltas(pair.grid, pair.delta, segments(zones, pair.length))

    zone_rows = []
    for zone in zones:
        ma, mb = zone_metrics(pair.grid, pair.a, zone), zone_metrics(pair.grid, pair.b, zone)
        zone_rows.append({"number": zone.number, "label": zone.label, "start_m": zone.start_m, "min_m": zone.min_m,
                          "a": ma, "b": mb,
                          "deltas": {"onset_m": _sub(ma["onset_m"], mb["onset_m"], 1),  # positive: A brakes later
                                     "braking_duration_s": _sub(ma["braking_duration_s"], mb["braking_duration_s"]),
                                     "min_speed_kmh": _sub(ma["min_speed_kmh"], mb["min_speed_kmh"], 1),
                                     "throttle_pickup_m": _sub(ma["throttle_pickup_m"], mb["throttle_pickup_m"], 1)}})

    sectors = ("duration_sector_1", "duration_sector_2", "duration_sector_3")
    traps = {"i1": "i1_speed", "i2": "i2_speed", "st": "st_speed"}
    return {
        "laps": {"a": _summary(a), "b": _summary(b), "selection": selection, "reference": pair.reference},
        "lap_delta_s": _sub(a.lap["lap_duration"], b.lap["lap_duration"]),
        "sector_deltas_s": [_sub(a.lap.get(s), b.lap.get(s)) for s in sectors],
        "speed_trap_deltas_kmh": {k: _sub(a.lap.get(f), b.lap.get(f), 0) for k, f in traps.items()},
        "segments": parts,
        "biggest_losses": sorted((p for p in parts if p["time_delta_s"] > 0.0005), key=lambda p: -p["time_delta_s"])[:3],
        "biggest_gains": sorted((p for p in parts if p["time_delta_s"] < -0.0005), key=lambda p: p["time_delta_s"])[:3],
        "zones": zone_rows,
        "full_throttle_share": {"a": full_throttle_share(pair.a["throttle"]), "b": full_throttle_share(pair.b["throttle"])},
        "trace": {"distance_m": _clean_floats(pair.grid, 1), "delta_s": _clean_floats(pair.delta, 3),
                  "speed_a": _clean_floats(pair.a["speed"], 1), "speed_b": _clean_floats(pair.b["speed"], 1),
                  "throttle_a": _clean_floats(pair.a["throttle"], 0), "throttle_b": _clean_floats(pair.b["throttle"], 0),
                  "brake_a": _clean_floats(pair.a["brake"], 0), "brake_b": _clean_floats(pair.b["brake"], 0)},
        "resolution_m": pair.resolution_m,
        "limitations": _limitations(a, b, pair.resolution_m, periods)
        + ([SOURCE_NOTE] if any(z.label.startswith("Turn") for z in zones) else []),
    }
