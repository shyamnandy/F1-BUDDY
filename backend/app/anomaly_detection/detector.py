"""Anomaly detection over a session (spec §10).

One driver at a time, to bound memory. The driver's clean laps are read in one query, and each is aligned by
distance to the driver's fastest clean lap. Every lap is then compared with the driver's own clean laps by the
methods in methods.py. Laps that aren't clean are excluded: lap 1, pit in- and out-laps, SC/VSC/red-flag laps,
and laps with incomplete telemetry. A driver needs at least 5 clean laps for a baseline.

Every run is recorded in anomaly_runs. A completed run replaces the session's earlier results for the same
method version in one transaction; a failed run leaves them as they were.

    run_id = start_run(pool, session_key)             # RUNNING; LookupError, RunActive
    outcome = execute_run(pool, run_id, session_key)  # COMPLETED or FAILED; never raises
"""

from __future__ import annotations

import bisect
import logging
import math
import time
import uuid
from collections import Counter
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

import numpy as np
import psycopg
from psycopg_pool import ConnectionPool

from app.analytics.comparison import lap_conditions
from app.analytics.corners import label_zones
from app.analytics.distance import (AlignedPair, LapTrace, Zone, align, braking_zones, build_trace,
                                    cumulative_distance, segments)
from app.analytics.laps import LapClass
from app.analytics.metrics import zone_metrics
from app.analytics.race_periods import RacePeriod
from app.anomaly_detection.methods import (ANOMALY_TYPES, METHOD_VERSION, METHODS, MIN_BASELINE_LAPS, Finding,
                                           braking_onset_shifts, braking_samples, explain, lap_time_outliers,
                                           lift_events, rpm_per_gear, speed_deficits, throttle_irregularity)
from app.repositories import anomalies as repo
from app.repositories import reads
from app.services.analytics_service import SessionContext, classify, load_context

log = logging.getLogger(__name__)

ID_NAMESPACE = uuid.UUID("3b8f2d0e-5c1a-4e7b-9f64-2d7c1e9a8b55")  # ids are stable across runs of one version
SEGMENT_MARGIN_M = 100.0
SEGMENT_MAX_POINTS = 600
PERIOD_NAMES = {"SC": "Safety Car", "VSC": "Virtual Safety Car", "RED": "red flag"}


class RunActive(Exception):
    """A detection run is already RUNNING for this session."""


@dataclass
class RunOutcome:
    status: str  # COMPLETED or FAILED
    summary: dict[str, Any] = field(default_factory=dict)
    error: str | None = None


@dataclass
class DriverResult:
    rows: list[dict[str, Any]]
    clean_laps: int
    skipped: str | None = None


def start_run(pool: ConnectionPool, session_key: int) -> uuid.UUID:
    run_id = uuid.uuid4()
    with pool.connection() as conn:
        if conn.execute("SELECT 1 FROM sessions WHERE session_key = %s", (session_key,)).fetchone() is None:
            raise LookupError(f"Session {session_key} is not in the database.")
        try:
            repo.insert_run(conn, run_id, session_key, METHOD_VERSION)
        except psycopg.errors.UniqueViolation:
            raise RunActive(f"Anomaly detection is already running for session {session_key}.") from None
    return run_id


def execute_run(pool: ConnectionPool, run_id: uuid.UUID, session_key: int) -> RunOutcome:
    started = time.monotonic()
    try:
        rows, summary = detect_session(pool, session_key)
        with pool.connection() as conn:  # one transaction: old results out, new in, run COMPLETED
            repo.complete_run(conn, run_id, session_key, METHOD_VERSION, rows, summary)
    except Exception as exc:  # recorded on the run, which is how the CLI and the API report it
        log.exception("anomaly detection run %s for session %s failed", run_id, session_key)
        error = f"{type(exc).__name__}: {exc}"[:2000]
        try:
            with pool.connection() as conn:
                repo.fail_run(conn, run_id, error)
        except Exception:
            log.exception("could not record that anomaly detection run %s failed", run_id)
        return RunOutcome("FAILED", error=error)
    log.info("anomaly detection run %s for session %s: %d anomalies in %d clean laps of %d drivers (%.1f s)", run_id,
             session_key, summary["anomalies"], summary["laps_analysed"], summary["drivers_analysed"],
             time.monotonic() - started)
    return RunOutcome("COMPLETED", summary)


def detect_session(pool: ConnectionPool, session_key: int) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    with pool.connection() as conn:
        ctx = load_context(conn, session_key)
        if ctx is None:
            raise LookupError(f"Session {session_key} is not in the database.")
        drivers = sorted(set(ctx.drivers) | {lap["driver_number"] for lap in ctx.laps})
        classes, periods, windows = classify(conn, ctx, drivers)
    rows: list[dict[str, Any]] = []
    skipped, analysed, laps = [], 0, 0
    for driver in drivers:
        with pool.connection() as conn:  # a short read per driver: no transaction is held between drivers
            result = detect_driver(conn, ctx, driver, classes, windows, periods)
        if result.skipped:
            skipped.append({"driver_number": driver, "acronym": ctx.acronym(driver), "reason": result.skipped})
            continue
        analysed += 1
        laps += result.clean_laps
        rows += result.rows
    by_type = Counter(r["anomaly_type"] for r in rows)
    by_severity = Counter(r["severity"] for r in rows)
    return rows, {"drivers_analysed": analysed, "laps_analysed": laps, "anomalies": len(rows),
                  "by_type": {t: by_type.get(t, 0) for t in ANOMALY_TYPES},
                  "by_severity": {s: by_severity.get(s, 0) for s in ("low", "medium", "high")}, "skipped": skipped}


def detect_driver(conn: psycopg.Connection, ctx: SessionContext, driver: int, classes: list[LapClass],
                  windows: dict[tuple[int, int], tuple[datetime, datetime]],
                  periods: list[RacePeriod] = ()) -> DriverResult:
    clean = sorted((c for c in classes if c.driver_number == driver and c.clean and c.lap_duration is not None),
                   key=lambda c: c.lap_number)
    if len(clean) < MIN_BASELINE_LAPS:
        return DriverResult([], len(clean), f"{len(clean)} clean laps; a baseline needs at least {MIN_BASELINE_LAPS}")
    traces = _traces(conn, ctx, driver, clean, windows)
    reference = min(clean, key=lambda c: c.lap_duration).lap_number
    pairs = {n: align(traces[reference], trace) for n, trace in traces.items()}  # the reference is always "a"
    base = pairs[reference]
    grid, length = base.grid, base.length
    zones = label_zones(braking_zones(grid, base.a["speed"], base.a["brake"]), ctx.corners, ctx.track_length, length)
    names = _zone_names(zones)
    distances = {n: _scaled_distance(trace, length) for n, trace in traces.items()}

    findings = lap_time_outliers([(c.lap_number, c.lap_duration) for c in clean], driver)
    findings += speed_deficits(grid, {n: p.b["speed"] for n, p in pairs.items()}, driver)
    onsets = {names[z.number]: {n: zone_metrics(grid, p.b, z)["onset_m"] for n, p in pairs.items()} for z in zones}
    findings += braking_onset_shifts(onsets, base.resolution_m, driver)
    findings += rpm_per_gear({n: (t.t[1:-1], t.gear[1:-1], t.rpm[1:-1],
                                  braking_samples(t.t[1:-1], t.speed[1:-1], t.brake[1:-1])) for n, t in traces.items()},
                             driver)
    findings += throttle_irregularity(
        {n: lift_events(distances[n], t.throttle, t.brake, zones) for n, t in traces.items()}, driver)

    median_speed = np.nanmedian(np.vstack([p.b["speed"] for p in pairs.values()]), axis=0)
    by_lap = {c.lap_number: c for c in clean}
    last_lap = max((c.lap_number for c in classes if c.driver_number == driver), default=None)
    shared = {"baseline_laps": len(clean), "reference_lap": reference, "resolution_m": base.resolution_m,
              "zones": zones, "median_speed": median_speed, "periods": list(periods), "last_lap": last_lap}
    rows = [_row(ctx, f, by_lap[f.lap_number], traces[f.lap_number], distances[f.lap_number], pairs[f.lap_number],
                 shared) for f in findings]
    return DriverResult(rows, len(clean))


def _traces(conn: psycopg.Connection, ctx: SessionContext, driver: int, clean: list[LapClass],
            windows: dict[tuple[int, int], tuple[datetime, datetime]]) -> dict[int, LapTrace]:
    """All of the driver's clean laps from one telemetry query, split by lap window."""
    spans = {c.lap_number: windows[(driver, c.lap_number)] for c in clean}
    samples = reads.telemetry(conn, ctx.session_key, driver, min(s for s, _ in spans.values()),
                              max(e for _, e in spans.values()))
    dates = [s["date"] for s in samples]
    traces = {}
    for c in clean:
        start, end = spans[c.lap_number]
        part = samples[bisect.bisect_left(dates, start):bisect.bisect_left(dates, end)]
        traces[c.lap_number] = build_trace(part, ctx.lap(driver, c.lap_number)["date_start"], c.lap_duration)
    return traces


def _scaled_distance(trace: LapTrace, length: float) -> np.ndarray:
    """Distance at each sample, scaled to the reference lap's length as align() scales it."""
    d = cumulative_distance(trace)
    return d * (length / d[-1]) if d[-1] > 0 else d


def race_situation(lap_number: int, last_lap: int | None, periods: list[RacePeriod]) -> list[str]:
    """What was special about a clean lap, so an anomaly on it reads with its likely reason."""
    labels = ["the first lap after the start"] if lap_number == 2 else []
    for p in periods:
        if p.end_lap is not None and lap_number == p.end_lap + 1:
            laps = f"lap {p.start_lap}" if p.start_lap == p.end_lap else f"laps {p.start_lap}-{p.end_lap}"
            labels.append(f"the first lap after the {PERIOD_NAMES.get(p.period_type, p.period_type)} ({laps})")
    if lap_number == last_lap:
        labels.append("the driver's final lap")
    return labels


def _zone_names(zones: list[Zone]) -> dict[int, str]:
    counts = Counter(z.label for z in zones)
    return {z.number: z.label if counts[z.label] == 1 else f"{z.label} (zone {z.number})" for z in zones}


def _round(value: Any, digits: int) -> float | None:
    if value is None or (isinstance(value, float | np.floating) and math.isnan(value)):
        return None
    return round(float(value), digits)


def _segment(grid: np.ndarray, observed: np.ndarray, baseline: np.ndarray, start_m: float, end_m: float) -> dict:
    """The lap's speed and the driver's median speed around the anomaly, for the detail view."""
    idx = np.nonzero((grid >= start_m - SEGMENT_MARGIN_M) & (grid <= end_m + SEGMENT_MARGIN_M))[0]
    idx = idx[::max(1, math.ceil(idx.size / SEGMENT_MAX_POINTS))]
    return {"distance_m": [_round(grid[i], 1) for i in idx], "observed_kmh": [_round(observed[i], 1) for i in idx],
            "baseline_kmh": [_round(baseline[i], 1) for i in idx]}


def _row(ctx: SessionContext, f: Finding, lap: LapClass, trace: LapTrace, distance: np.ndarray, pair: AlignedPair,
         shared: dict[str, Any]) -> dict[str, Any]:
    if f.start_m is not None:  # distance-based: speed deficit, braking onset
        start_m, end_m = f.start_m, f.end_m
        t0, t1 = (float(x) for x in np.interp([f.start_m, f.end_m], pair.grid, pair.b["t"]))
    elif f.start_s is not None:  # sample-based: RPM in a gear
        t0, t1 = f.start_s, f.end_s
        start_m, end_m = (float(x) for x in np.interp([t0, t1], trace.t, distance))
    else:  # the whole lap: lap time, throttle pattern
        t0, t1, start_m, end_m = 0.0, float(lap.lap_duration), None, None
    begin = ctx.lap(f.driver_number, f.lap_number)["date_start"]
    stints = [s for s in ctx.stints if s["driver_number"] == f.driver_number]
    situation = race_situation(f.lap_number, shared["last_lap"], shared["periods"])
    context: dict[str, Any] = {"conditions": lap_conditions(f.lap_number, begin, stints, ctx.weather),
                               "race_situation": situation, "flags": list(lap.flags),
                               "baseline_laps": shared["baseline_laps"],
                               "reference_lap": shared["reference_lap"], "threshold": METHODS[f.anomaly_type][1],
                               "detail": f.detail}
    if f.anomaly_type == "braking_onset_shift":
        context.update(zone=f.detail["zone"], resolution_m=shared["resolution_m"])
    if start_m is not None:
        context["where"] = [p["label"] for p in segments(shared["zones"], pair.length)
                            if p["start_m"] <= end_m and p["end_m"] >= start_m]
    if f.start_m is not None:
        context["segment"] = _segment(pair.grid, pair.b["speed"], shared["median_speed"], start_m, end_m)
    key = "|".join(str(x) for x in (ctx.session_key, METHOD_VERSION, f.driver_number, f.anomaly_type, f.lap_number,
                                    _round(start_m, 1), f.start_s, f.detail.get("zone"), f.detail.get("gear")))
    return {"anomaly_id": uuid.uuid5(ID_NAMESPACE, key), "session_key": ctx.session_key,
            "driver_number": f.driver_number, "lap_number": f.lap_number,
            "start_date": begin + timedelta(seconds=t0), "end_date": begin + timedelta(seconds=t1),
            "start_distance_m": _round(start_m, 1), "end_distance_m": _round(end_m, 1),
            "anomaly_type": f.anomaly_type, "observed_value": float(f.observed), "baseline_value": float(f.baseline),
            "robust_z": round(float(f.robust_z), 2), "severity": f.severity, "method": METHODS[f.anomaly_type][0],
            "method_version": METHOD_VERSION, "context": context,
            "explanation": explain(f, ctx.acronym(f.driver_number), situation)}
