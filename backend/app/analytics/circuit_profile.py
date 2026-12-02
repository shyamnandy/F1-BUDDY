"""The circuit's character from one fast lap's telemetry: corners by minimum speed, and full-throttle straights.
Pure functions over a lap_report; no database access."""

from __future__ import annotations

from typing import Any, Literal

from app.analytics.metrics import FULL_THROTTLE

SLOW_BELOW_KMH = 120.0
FAST_FROM_KMH = 200.0
MIN_STRAIGHT_M = 300.0


def speed_class(min_speed_kmh: float) -> Literal["slow", "medium", "fast"]:
    if min_speed_kmh < SLOW_BELOW_KMH:
        return "slow"
    return "fast" if min_speed_kmh >= FAST_FROM_KMH else "medium"


def full_throttle_stretches(distance_m: list[float], throttle: list[float | None], speed: list[float | None],
                            min_length_m: float = MIN_STRAIGHT_M) -> list[dict[str, Any]]:
    """Contiguous runs at full throttle lasting at least `min_length_m`, in lap order. A missing sample ends a run."""
    runs: list[tuple[int, int]] = []
    start: int | None = None
    for i, value in enumerate(throttle):
        if value is not None and value >= FULL_THROTTLE:
            if start is None:
                start = i
        elif start is not None:
            runs.append((start, i - 1))
            start = None
    if start is not None:
        runs.append((start, len(throttle) - 1))

    out = []
    for first, last in runs:
        length = distance_m[last] - distance_m[first]
        if length < min_length_m:
            continue
        speeds = [v for v in speed[first:last + 1] if v is not None]
        out.append({"start_m": round(distance_m[first], 1), "end_m": round(distance_m[last], 1),
                    "length_m": round(length, 1), "top_speed_kmh": round(max(speeds), 1) if speeds else None})
    return out


def circuit_profile(report: dict[str, Any]) -> dict[str, Any]:
    corners = [{"label": z["label"], "at_m": z["min_m"], "min_speed_kmh": z["min_speed_kmh"],
                "min_gear": z.get("min_gear"), "speed_class": speed_class(z["min_speed_kmh"])}
               for z in report["zones"] if z.get("min_speed_kmh") is not None]
    counts = {"slow": 0, "medium": 0, "fast": 0}
    for c in corners:
        counts[c["speed_class"]] += 1

    trace = report["trace"]
    straights = full_throttle_stretches(trace["distance_m"], trace["throttle"], trace["speed"])
    for s in straights:
        before = [c for c in corners if c["at_m"] is not None and c["at_m"] < s["start_m"]]
        s["after"] = max(before, key=lambda c: c["at_m"])["label"] if before else "start"
    share = report.get("full_throttle_share")
    return {"corners": corners, "counts": counts, "straights": straights,
            "longest_straight": max(straights, key=lambda s: s["length_m"]) if straights else None,
            "full_throttle_share": round(share, 3) if share is not None else None,
            "lap_length_m": round(trace["distance_m"][-1]) if trace["distance_m"] else None}
