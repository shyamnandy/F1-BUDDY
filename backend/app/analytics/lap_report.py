"""One lap in detail (spec §9.5, §12 lap-analysis): zones, throttle, braking, gears, and its stint's trend."""

from __future__ import annotations

from typing import Any

import numpy as np

from app.analytics.comparison import LapInput, _clean_floats, standing_limitations
from app.analytics.corners import SOURCE_NOTE, Corner, label_zones
from app.analytics.distance import align, braking_zones, build_trace
from app.analytics.laps import LapClass
from app.analytics.metrics import (brake_onsets, consistency, full_throttle_share, gear_usage, rpm_by_gear,
                                   theil_sen_slope, zone_metrics)

FUEL_NOTE = ("Degradation is the trend of clean-lap times within the stint. It is confounded by fuel burn-off "
             "(cars get lighter), and fuel load isn't in the data.")


def _max(values: np.ndarray) -> float | None:
    return None if np.all(np.isnan(values)) else round(float(np.nanmax(values)), 1)


def stint_summary(lap: LapInput, classes: list[LapClass], stints: list[dict[str, Any]]) -> dict[str, Any] | None:
    number = lap.lap["lap_number"]
    stint = next((s for s in stints if s.get("lap_start") is not None
                  and s["lap_start"] <= number <= (s.get("lap_end") or 10**6)), None)
    if stint is None:
        return None
    clean = sorted((c for c in classes if c.driver_number == lap.driver_number and c.clean
                    and stint["lap_start"] <= c.lap_number <= (stint.get("lap_end") or 10**6)), key=lambda c: c.lap_number)
    slope = theil_sen_slope([c.lap_number for c in clean], [c.lap_duration for c in clean])
    return {"stint_number": stint.get("stint_number"), "compound": stint.get("compound"),
            "clean_laps": [c.lap_number for c in clean], "consistency": consistency([c.lap_duration for c in clean]),
            "degradation_s_per_lap": round(slope, 3) if slope is not None else None, "note": FUEL_NOTE}


def lap_report(lap: LapInput, classes: list[LapClass], stints: list[dict[str, Any]], corners: list[Corner],
               track_length: float | None) -> dict[str, Any]:
    trace = build_trace(lap.samples, lap.lap["date_start"], lap.lap["lap_duration"])
    pair = align(trace, trace)
    on = pair.a
    zones = label_zones(braking_zones(pair.grid, on["speed"], on["brake"]), corners, track_length, pair.length)
    c = lap.classification
    limitations = standing_limitations(pair.resolution_m)
    if c and not c.clean:
        limitations.append(f"This isn't a clean lap ({', '.join(c.reasons)}).")
    if any(z.label.startswith("Turn") for z in zones):
        limitations.append(SOURCE_NOTE)
    return {
        "lap": {"driver_number": lap.driver_number, "acronym": lap.acronym, "lap_number": lap.lap["lap_number"],
                "lap_duration": lap.lap["lap_duration"],
                "sectors": [lap.lap.get(f"duration_sector_{i}") for i in (1, 2, 3)],
                "speed_traps": {"i1": lap.lap.get("i1_speed"), "i2": lap.lap.get("i2_speed"), "st": lap.lap.get("st_speed")},
                "clean": c.clean if c else None, "reasons": c.reasons if c else [], "flags": c.flags if c else [],
                "conditions": lap.conditions},
        "zones": [{"number": z.number, "label": z.label, "start_m": z.start_m, "min_m": z.min_m,
                   **zone_metrics(pair.grid, on, z)} for z in zones],
        "full_throttle_share": full_throttle_share(on["throttle"]),
        "braking_events": len(brake_onsets(on["brake"])),
        "max_speed_kmh": _max(on["speed"]),
        "max_rpm": _max(on["rpm"]),
        "gear_usage": gear_usage(on["gear"]),
        "rpm_by_gear": rpm_by_gear(on["gear"], on["rpm"]),
        "stint": stint_summary(lap, classes, stints),
        "trace": {"distance_m": _clean_floats(pair.grid, 1), "speed": _clean_floats(on["speed"], 1),
                  "throttle": _clean_floats(on["throttle"], 0), "brake": _clean_floats(on["brake"], 0),
                  "gear": _clean_floats(on["gear"], 0)},
        "resolution_m": pair.resolution_m,
        "limitations": limitations,
    }
