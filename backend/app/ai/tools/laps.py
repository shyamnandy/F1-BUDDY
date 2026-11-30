"""get_lap_times: lap times with each lap's status, for pace and consistency questions."""

from __future__ import annotations

import statistics

from pydantic import BaseModel, ConfigDict, Field

from app.ai.tools.base import DriverRef, Tool, ToolEnv, declaration, register

MAX_DRIVERS = 3


class LapTimesArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    drivers: list[DriverRef] = Field(min_length=1, max_length=MAX_DRIVERS)
    clean_only: bool = False


def run(args: LapTimesArgs, env: ToolEnv) -> dict:
    ai = env.ai
    out, rows = [], 0
    for number in dict.fromkeys(ai.resolve(d) for d in args.drivers):
        classes = sorted(ai.driver_classes(number), key=lambda c: c.lap_number)
        clean = [c for c in classes if c.clean and c.lap_duration is not None]
        shown = clean if args.clean_only else classes
        rows += len(shown)
        fastest = min(clean, key=lambda c: c.lap_duration, default=None)
        stints = sorted((s for s in ai.analytics.stints if s["driver_number"] == number),
                        key=lambda s: s.get("stint_number") or 0)
        out.append({
            "driver_number": number, "acronym": ai.acronym(number),
            "laps": [[c.lap_number, c.lap_duration, "clean" if c.clean else ", ".join(c.reasons)]
                     + (["flags: " + ", ".join(c.flags)] if c.flags else []) for c in shown],
            "clean_laps": len(clean),
            "fastest_clean": {"lap": fastest.lap_number, "time_s": fastest.lap_duration} if fastest else None,
            "median_clean_s": round(statistics.median(c.lap_duration for c in clean), 3) if clean else None,
            "stints": [{"stint": s.get("stint_number"), "compound": s.get("compound"), "laps": f"{s.get('lap_start')}-"
                        f"{s.get('lap_end') or ''}", "tyre_age_at_start": s.get("tyre_age_at_start")} for s in stints],
        })
    return {"drivers": out, "units": "lap times in s",
            "evidence": {"laps_format": "[lap, time_s, status]; status is 'clean' or why the lap is not clean"},
            "limitations": ["Clean laps exclude lap 1, pit in/out laps, SC/VSC/red-flag laps and incomplete telemetry.",
                            "No fuel-load data: pace trends mix fuel burn-off and tyre wear."],
            "data_used": {"laps": rows}}


register(Tool("get_lap_times", LapTimesArgs, declaration(
    "get_lap_times", "Lap times of up to 3 drivers with each lap's status (clean, or why not), the fastest and median "
    "clean lap, and stints with compounds. For pace, consistency and stint questions.",
    {"drivers": {"type": "array", "items": {"type": "string"}, "maxItems": MAX_DRIVERS,
                 "description": "Car numbers, acronyms or names"},
     "clean_only": {"type": "boolean", "description": "Only clean laps"}}, ["drivers"]), run))
