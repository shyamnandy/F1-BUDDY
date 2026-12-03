"""compare_drivers, analyze_lap and the per-channel tools (analyze_speed, analyze_braking, analyze_throttle,
analyze_rpm). All call the Phase 5 analytics (comparison, lap_report); none recomputes anything itself."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.ai.tools.base import (LAP_RANGE, DriverRef, Tool, ToolEnv, compact, declaration, lap_range, r, register,
                               require_lap)
from app.analytics.comparison import MODES, compare, select_laps
from app.analytics.lap_report import lap_report
from app.services.analytics_service import lap_input

MAX_LAPS = 5
MAX_RANGE_LAPS = 10
DRIVER = {"type": "string", "description": "Car number, acronym or name"}


def _brief(lap: dict[str, Any]) -> dict[str, Any]:
    return {"lap": lap["lap_number"], "lap_duration_s": lap["lap_duration"], "clean": lap.get("clean"),
            "reasons": lap.get("reasons") or [], "flags": lap.get("flags") or [], "conditions": lap.get("conditions")}


# ------------------------------------------------------------------ compare_drivers

class CompareArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    driver_a: DriverRef
    driver_b: DriverRef
    mode: Literal["fastest_clean", "same_lap", "median_clean"] = "fastest_clean"
    laps: str | None = Field(None, pattern=r"^\d{1,3}(-\d{1,3})?$")


def _faster(diff: float | None, a: str, b: str, a_wins_when_positive: bool, unit: str) -> dict[str, Any] | None:
    """Who comes out ahead, named: {"driver" or "faster": ..., "by_<unit>": |diff|}. No signs to misread."""
    if diff is None:
        return None
    key = "faster" if unit == "s" else "driver"
    if abs(diff) < 1e-9:
        return {key: "level", f"by_{unit}": 0.0}
    return {key: a if (diff > 0) == a_wins_when_positive else b, f"by_{unit}": round(abs(diff), 3)}


def run_compare(args: CompareArgs, env: ToolEnv) -> dict:
    ai = env.ai
    a, b = ai.resolve(args.driver_a), ai.resolve(args.driver_b)
    if a == b:
        raise ValueError("Pick two different drivers to compare.")
    if args.laps:
        require_lap(env, int(args.laps.split("-")[0]))
    lap_a, lap_b, selection = select_laps(ai.driver_classes(a), ai.driver_classes(b), args.mode, args.laps)
    with env.pool.connection() as conn:
        first = lap_input(conn, ai.analytics, a, lap_a, ai.classes)
        second = lap_input(conn, ai.analytics, b, lap_b, ai.classes)
    c = compare(first, second, selection, ai.periods, ai.analytics.corners, ai.analytics.track_length)
    A, B = ai.acronym(a), ai.acronym(b)

    def gain(s: dict[str, Any]) -> dict[str, Any]:
        return {"label": s["label"], "start_m": r(s["start_m"]), "end_m": r(s["end_m"]),
                "seconds": round(abs(s["time_delta_s"]), 3)}

    zone_keys = ("onset_m", "min_speed_kmh", "throttle_pickup_m", "min_gear")
    zones = []
    for z in c["zones"]:
        d = z["deltas"]  # all A - B
        zones.append({"label": z["label"], A: compact(z["a"], zone_keys), B: compact(z["b"], zone_keys),
                      "brakes_later": _faster(d["onset_m"], A, B, True, "m"),
                      "higher_minimum_speed": _faster(d["min_speed_kmh"], A, B, True, "kmh"),
                      "earlier_throttle_pickup": _faster(d["throttle_pickup_m"], A, B, False, "m")})
    return {
        "laps": {A: {"driver_number": a, **_brief(c["laps"]["a"])}, B: {"driver_number": b, **_brief(c["laps"]["b"])},
                 "selection": c["laps"]["selection"], "distances_from": A if c["laps"]["reference"] == "a" else B},
        "lap_gap": _faster(c["lap_delta_s"], A, B, False, "s"),
        "sector_gaps": [{"sector": i, **_faster(d, A, B, False, "s")} for i, d in enumerate(c["sector_deltas_s"], 1)
                        if d is not None],
        "speed_traps": [{"trap": k, **_faster(d, A, B, True, "kmh")} for k, d in c["speed_trap_deltas_kmh"].items()
                        if d is not None],
        "time_gained": {A: [gain(s) for s in c["biggest_gains"][:3]], B: [gain(s) for s in c["biggest_losses"][:3]]},
        "time_gained_about": "the three stretches where each driver gained most time on the other",
        "zones": zones,
        "full_throttle_share": {A: r(c["full_throttle_share"]["a"], 3), B: r(c["full_throttle_share"]["b"], 3)},
        "resolution_m": c["resolution_m"],
        "evidence": {"laps": [{"driver": ai.acronym(x.driver_number), "lap": x.lap["lap_number"],
                               "date_start": x.lap["date_start"]} for x in (first, second)]},
        "limitations": c["limitations"],
        "data_used": {"telemetry_samples": len(first.samples) + len(second.samples)},
    }


register(Tool("compare_drivers", CompareArgs, declaration(
    "compare_drivers", "Two drivers' laps aligned by distance: lap and sector deltas, where time was lost or gained, and "
    "braking, minimum speed and throttle pick-up per braking zone. Modes: fastest_clean (default), same_lap (laps='28'), "
    "median_clean (laps='20-40').",
    {"driver_a": DRIVER, "driver_b": DRIVER, "mode": {"type": "string", "enum": list(MODES)},
     "laps": {"type": "string", "description": "A lap ('28') for same_lap, a range ('20-40') for median_clean"}},
    ["driver_a", "driver_b"]), run_compare))


# ------------------------------------------------------------------ analyze_lap

class LapArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    driver: DriverRef
    lap: int = Field(ge=1, le=200)


def _report(env: ToolEnv, number: int, lap: int) -> dict[str, Any]:
    ai = env.ai
    require_lap(env, lap)
    with env.pool.connection() as conn:
        data = lap_input(conn, ai.analytics, number, lap, ai.classes)
    report = lap_report(data, ai.classes, [s for s in ai.analytics.stints if s["driver_number"] == number],
                        ai.analytics.corners, ai.analytics.track_length)
    report["samples"] = len(data.samples)
    return report


def run_lap(args: LapArgs, env: ToolEnv) -> dict:
    number = env.ai.resolve(args.driver)
    rep = _report(env, number, args.lap)
    lap = rep["lap"]
    zone_keys = ("start_m", "onset_m", "braking_distance_m", "min_speed_kmh", "min_speed_m", "throttle_pickup_m",
                 "min_gear")
    return {
        "driver_number": number, "acronym": env.ai.acronym(number), **_brief(lap),
        "sectors_s": lap["sectors"], "speed_traps_kmh": lap["speed_traps"],
        "zones": [{"label": z["label"], **compact(z, zone_keys)} for z in rep["zones"]],
        "full_throttle_share": r(rep["full_throttle_share"], 3), "braking_events": rep["braking_events"],
        "max_speed_kmh": rep["max_speed_kmh"], "max_rpm": rep["max_rpm"], "gear_usage": rep["gear_usage"],
        "rpm_by_gear": rep["rpm_by_gear"], "stint": rep["stint"], "resolution_m": rep["resolution_m"],
        "evidence": {"lap": args.lap, "date_start": env.ai.analytics.lap(number, args.lap)["date_start"]},
        "limitations": rep["limitations"], "data_used": {"telemetry_samples": rep["samples"]},
    }


register(Tool("analyze_lap", LapArgs, declaration(
    "analyze_lap", "One lap in detail: time, sectors, speed traps, each braking zone (onset, braking distance, minimum "
    "speed, throttle pick-up, lowest gear), full-throttle share, gears and RPM, conditions and the stint's trend.",
    {"driver": DRIVER, "lap": {"type": "integer", "minimum": 1}}, ["driver", "lap"]), run_lap))


# ------------------------------------------------------------------ analyze_speed / braking / throttle / rpm

class ChannelArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    driver: DriverRef
    laps: list[int] | None = Field(None, min_length=1, max_length=MAX_LAPS)
    lap_range: str | None = Field(None, pattern=LAP_RANGE)
    compare_driver: DriverRef | None = None

    @model_validator(mode="after")
    def _one_selection(self) -> "ChannelArgs":
        if (self.laps is None) == (self.lap_range is None):
            raise ValueError("give either laps (up to 5) or lap_range ('20-30'), not both")
        if self.laps and any(not 1 <= n <= 200 for n in self.laps):
            raise ValueError("lap numbers run from 1 to 200")
        return self


CHANNELS: dict[str, dict[str, Any]] = {
    "speed": {"lap": ("max_speed_kmh",), "traps": True,
              "zone": ("min_speed_kmh", "min_speed_m", "avg_speed_kmh", "max_speed_kmh"),
              "about": "top speed, speed traps and each braking zone's minimum, average and entry speed"},
    "braking": {"lap": ("braking_events",), "traps": False,
                "zone": ("onset_m", "braking_distance_m", "braking_duration_s", "min_speed_kmh"),
                "about": "each braking zone's brake onset, braking distance and duration, and minimum speed"},
    "throttle": {"lap": ("full_throttle_share",), "traps": False,
                 "zone": ("throttle_pickup_m", "min_speed_kmh"),
                 "about": "full-throttle share of the lap and how soon after each corner's minimum it returns"},
    "rpm": {"lap": ("max_rpm", "rpm_by_gear", "gear_usage"), "traps": False, "zone": ("min_gear",),
            "about": "maximum RPM, median RPM in each gear, gear usage and each zone's lowest gear"},
}


def _selected_laps(env: ToolEnv, number: int, args: ChannelArgs) -> tuple[list[int], list[str]]:
    if args.laps:
        for lap in args.laps:
            require_lap(env, lap)
        return list(dict.fromkeys(args.laps)), []
    first, last = lap_range(args.lap_range)
    require_lap(env, first)
    clean = [c.lap_number for c in env.ai.driver_classes(number)
             if c.clean and first <= c.lap_number <= last and c.lap_duration is not None]
    if not clean:
        raise ValueError(f"{env.ai.acronym(number)} has no clean lap in laps {first}-{last}.")
    notes = [f"Laps {first}-{last}: the {len(clean)} clean laps only."]
    if len(clean) > MAX_RANGE_LAPS:
        step = (len(clean) - 1) / (MAX_RANGE_LAPS - 1)
        clean = sorted({clean[round(i * step)] for i in range(MAX_RANGE_LAPS)})
        notes.append(f"Showing {len(clean)} evenly spaced clean laps of the range.")
    return clean, notes


def _channel_lap(env: ToolEnv, number: int, lap: int, channel: str) -> dict[str, Any]:
    spec = CHANNELS[channel]
    rep = _report(env, number, lap)
    entry = {**_brief(rep["lap"]), **{k: r(rep[k], 3) for k in spec["lap"]}}
    if spec["traps"]:
        entry["speed_traps_kmh"] = rep["lap"]["speed_traps"]
    entry["zones"] = [{"label": z["label"], **compact(z, spec["zone"])} for z in rep["zones"]]
    entry["_samples"] = rep["samples"]
    entry["_resolution_m"] = rep["resolution_m"]
    return entry


def _channel_tool(channel: str):
    def run(args: ChannelArgs, env: ToolEnv) -> dict:
        ai = env.ai
        number = ai.resolve(args.driver)
        laps, notes = _selected_laps(env, number, args)
        drivers = [number] + ([ai.resolve(args.compare_driver)] if args.compare_driver else [])
        out, samples, resolution = [], 0, None
        for d in dict.fromkeys(drivers):
            entries = []
            for lap in laps:
                try:
                    entry = _channel_lap(env, d, lap, channel)
                except (LookupError, ValueError) as exc:
                    notes.append(f"{ai.acronym(d)} lap {lap}: {exc}")
                    continue
                samples += entry.pop("_samples")
                resolution = entry.pop("_resolution_m")
                entries.append(entry)
            out.append({"driver_number": d, "acronym": ai.acronym(d), "laps": entries})
        if not any(o["laps"] for o in out):
            raise ValueError("None of the requested laps could be analysed: " + "; ".join(notes))
        return {"channel": channel, "about": CHANNELS[channel]["about"], "drivers": out, "resolution_m": resolution,
                "evidence": {"laps": laps},
                "limitations": notes + [f"Braking points are resolvable to about {resolution} m (sampling).",
                                        "Zones come from each lap's own braking; turn labels make them comparable."],
                "data_used": {"telemetry_samples": samples}}
    return run


for _channel in CHANNELS:
    register(Tool(f"analyze_{_channel}", ChannelArgs, declaration(
        f"analyze_{_channel}", f"Per lap, {CHANNELS[_channel]['about']}. Up to 5 laps, or a lap range (clean laps "
        "only), optionally with the same laps of a second driver.",
        {"driver": DRIVER, "laps": {"type": "array", "items": {"type": "integer"}, "maxItems": MAX_LAPS},
         "lap_range": {"type": "string", "description": "For example '20-30'"},
         "compare_driver": DRIVER}, ["driver"]), _channel_tool(_channel)))
