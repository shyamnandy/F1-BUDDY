"""get_circuit_profile (the track's character from one fast lap) and get_sector_benchmark (sectors against the field)."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.ai.tools.analysis import DRIVER, _report
from app.ai.tools.base import DriverRef, Tool, ToolEnv, declaration, register
from app.analytics import race_state as rs
from app.analytics.circuit_profile import FAST_FROM_KMH, SLOW_BELOW_KMH, circuit_profile
from app.analytics.sectors import race_sector_summary

TOP = 3


# ------------------------------------------------------------------ get_circuit_profile

class ProfileArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    driver: DriverRef | None = None
    lap: int | None = Field(None, ge=1, le=200)


def run_profile(args: ProfileArgs, env: ToolEnv) -> dict:
    ai = env.ai
    if args.lap is not None and args.driver is None:
        raise ValueError("Give a driver with the lap.")
    if args.lap is not None:
        number, lap = ai.resolve(args.driver), args.lap
        duration = next((c.lap_duration for c in ai.driver_classes(number) if c.lap_number == lap), None)
    else:
        pool = ai.driver_classes(ai.resolve(args.driver)) if args.driver is not None else ai.classes
        candidates = [c for c in pool if c.clean and c.lap_duration]
        if not candidates:
            raise ValueError("There is no clean lap to take the circuit's profile from.")
        best = min(candidates, key=lambda c: c.lap_duration)
        number, lap, duration = best.driver_number, best.lap_number, best.lap_duration
    report = _report(env, number, lap)
    acronym = ai.acronym(number)
    return {
        "reference": {"driver_number": number, "acronym": acronym, "lap": lap, "lap_time_s": duration},
        **circuit_profile(report),
        "speed_classes": {"slow": f"below {SLOW_BELOW_KMH:.0f} km/h",
                          "medium": f"{SLOW_BELOW_KMH:.0f} to {FAST_FROM_KMH:.0f} km/h",
                          "fast": f"{FAST_FROM_KMH:.0f} km/h and above"},
        "evidence": {"lap": lap, "driver": acronym},
        "limitations": [*report["limitations"],
                        "Corners taken without braking (flat-out kinks) are not braking zones, so they are not listed.",
                        "Speed classes are this product's bands, from one lap's minimum speeds."],
        "data_used": {"telemetry_samples": report["samples"]},
    }


register(Tool("get_circuit_profile", ProfileArgs, declaration(
    "get_circuit_profile", "The circuit's character from real telemetry of one fast lap: each braking corner's minimum "
    "speed and gear, classed slow, medium or fast, and the full-throttle straights with their length and top speed. "
    "For 'what kind of track is this' and where a car needs to be good.",
    {"driver": DRIVER, "lap": {"type": "integer", "minimum": 1}}, []), run_profile))


# ------------------------------------------------------------------ get_sector_benchmark

class BenchmarkArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    drivers: list[DriverRef] = Field(default_factory=list, max_length=22)


def _rank(value: float, values: list[float], faster_is_lower: bool) -> int:
    return 1 + sum(1 for v in values if (v < value if faster_is_lower else v > value))


def run_benchmark(args: BenchmarkArgs, env: ToolEnv) -> dict:
    ai = env.ai
    times = rs.lap_times(ai.analytics.laps)
    total_laps = max((len(t) for t in times.values()), default=0)
    summary = race_sector_summary(ai.analytics.laps, ai.analytics.pits, ai.periods, total_laps)
    rows = {n: d for n, d in summary["drivers"].items() if any(b is not None for b in d["best"])}
    field_best = [{"sector": b["sector"], "time_s": b["time_s"], "acronym": ai.acronym(b["driver_number"])}
                  for b in summary["field_best"]]
    ideal = round(sum(b["time_s"] for b in field_best), 3) if len(field_best) == 3 else None
    out: dict[str, Any] = {"field_best": field_best, "field_ideal_lap_s": ideal, "field_size": len(rows)}

    speeds = {n: d["top_speed_kmh"] for n, d in summary["drivers"].items() if d["top_speed_kmh"] is not None}
    if args.drivers:
        chosen = list(dict.fromkeys(ai.resolve(d) for d in args.drivers))
        entries = []
        for number in chosen:
            row = summary["drivers"].get(number) or {"laps_used": 0, "best": [None] * 3, "median": [None] * 3,
                                                     "top_speed_kmh": None}
            sectors = []
            for i in range(3):
                best = row["best"][i]
                if best is None:
                    continue
                field = [d["best"][i] for d in rows.values() if d["best"][i] is not None]
                sectors.append({"sector": i + 1, "best_s": best, "median_s": row["median"][i],
                                "rank": _rank(best, field, True),
                                "behind_field_best_s": round(best - min(field), 3)})
            mine = row["best"]
            speed = row["top_speed_kmh"]
            entries.append({"driver_number": number, "acronym": ai.acronym(number), "laps_used": row["laps_used"],
                            "sectors": sectors,
                            "ideal_lap_s": round(sum(mine), 3) if all(b is not None for b in mine) else None,
                            "top_speed_kmh": speed,
                            "top_speed_rank": _rank(speed, list(speeds.values()), False) if speed is not None else None})
        out["drivers"] = entries
    else:
        leaders: dict[str, Any] = {}
        for i in range(3):
            ranked = sorted((d["best"][i], n) for n, d in rows.items() if d["best"][i] is not None)[:TOP]
            leaders[f"sector_{i + 1}"] = [{"acronym": ai.acronym(n), "best_s": t} for t, n in ranked]
        fastest = sorted(((-v, n) for n, v in speeds.items()))[:TOP]
        leaders["top_speed"] = [{"acronym": ai.acronym(n), "kmh": -v} for v, n in fastest]
        out["leaders"] = leaders

    out.update({
        "evidence": {"source": "official sector times and speed-trap readings"},
        "limitations": ["Sector times use racing laps only: not lap 1, pit in/out laps, or Safety Car, VSC and "
                        "red-flag laps.",
                        "An ideal lap adds a driver's best three sectors, which can come from different laps.",
                        "The top speed is the highest speed-trap reading over every lap, including laps "
                        "left out of the sector times (lap 1, pit laps and Safety Car laps); it is measured at one "
                        "point of the lap."],
        "data_used": {"laps": sum(d["laps_used"] for d in summary["drivers"].values())}})
    return out


register(Tool("get_sector_benchmark", BenchmarkArgs, declaration(
    "get_sector_benchmark", "Sector times against the whole field: each sector's best, every chosen driver's best and "
    "median per sector with their rank and gap to the field's best, ideal laps, and speed-trap top speeds with rank. "
    "For who was quickest where, and who had the highest top speed. Leave drivers empty for the field's leaders "
    "(the top three in each sector and in top speed); name drivers (any number, the whole field in one call) for "
    "their own rows and ranks.",
    {"drivers": {"type": "array", "items": DRIVER, "maxItems": 22}}, []), run_benchmark))
