"""Replay engine (spec §7.1–7.2): reference data, then car data window by window.

A window's checkpoint is written only after Kafka has confirmed every message in it, so a
restart resumes from the last whole window (re-sending part of a window is safe: event IDs are
deterministic and the database deduplicates). Pause and stop take effect at the next sample,
after the messages already sent have been confirmed.
"""

from __future__ import annotations

import logging
import math
import threading
import time
import uuid
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable

from app.events import build_event
from app.fetcher import ENDPOINT_EVENT_TYPE, session_windows
from app.kafka_producer import DeliveryFailed
from app.normalizer import fill_missing, parse_timestamp, quality_flags
from app.openf1_client import FetchFailed, SourceUnavailable

log = logging.getLogger(__name__)

# Car samples per second per driver: measured 3.72 (verification notes §3.2), rounded up so the cap holds.
SAMPLE_RATE_HZ = 3.8
PAUSE_POLL_SECONDS = 0.5


def effective_speed(requested: float, drivers: int, cap: int) -> float:
    """The requested speed, clamped so `drivers` x 3.8 Hz x speed stays under the publish cap."""
    return min(requested, math.floor(cap / (drivers * SAMPLE_RATE_HZ) * 100) / 100)


class TokenBucket:
    """Publish-rate cap (MAX_PUBLISH_MSGS_PER_S), allowing at most one second of burst."""

    def __init__(self, rate: float, clock: Callable[[], float] = time.monotonic,
                 sleep: Callable[[float], None] = time.sleep) -> None:
        self.rate = rate
        self.tokens = float(rate)
        self.clock = clock
        self.sleep = sleep
        self.last = clock()

    def take(self) -> None:
        """Take one token. The balance may go negative: the deficit is slept off once, and that time is
        credited back on the next call. (No retry loop: a loop that re-checks the clock can spin forever
        when the deficit is smaller than the clock's resolution.)"""
        now = self.clock()
        self.tokens = min(self.rate, self.tokens + (now - self.last) * self.rate)
        self.last = now
        self.tokens -= 1
        if self.tokens < 0:
            self.sleep(-self.tokens / self.rate)


class Control:
    """Pause/resume/stop requests from the worker's command loop to the replay thread."""

    def __init__(self, sleep: Callable[[float], None] = time.sleep) -> None:
        self._pause = threading.Event()
        self._stop = threading.Event()
        self._sleep = sleep

    @property
    def paused(self) -> bool:
        return self._pause.is_set()

    @property
    def stopped(self) -> bool:
        return self._stop.is_set()

    def request_pause(self) -> None:
        self._pause.set()

    def request_resume(self) -> None:
        self._pause.clear()

    def request_stop(self) -> None:
        self._stop.set()

    def wait_while_paused(self) -> None:
        while self.paused and not self.stopped:
            self._sleep(PAUSE_POLL_SECONDS)


class Pacer:
    """Paced mode: release samples at their source-time spacing divided by the speed."""

    def __init__(self, speed: float, clock: Callable[[], float], sleep: Callable[[float], None], control: Control) -> None:
        self.speed, self.clock, self.sleep, self.control = speed, clock, sleep, control
        self.anchor: tuple[datetime, float] | None = None

    def reset(self) -> None:
        self.anchor = None

    def wait_until(self, source_time: datetime) -> None:
        """Returns when the sample is due, or early if a pause or stop is requested."""
        if self.anchor is None:
            self.anchor = (source_time, self.clock())
            return
        source_zero, wall_zero = self.anchor
        due = wall_zero + (source_time - source_zero).total_seconds() / self.speed
        while not (self.control.paused or self.control.stopped):
            remaining = due - self.clock()
            if remaining <= 0:
                return
            self.sleep(min(remaining, PAUSE_POLL_SECONDS))


@dataclass(frozen=True)
class ReplayPlan:
    replay_id: uuid.UUID
    session_key: int
    mode: str  # "paced" or "backfill"
    speed: float  # effective speed (already clamped)
    drivers: list[int] | None  # None = every driver in the session
    since: datetime | None = None
    until: datetime | None = None


class _Stopped(Exception):
    pass


class ReplayEngine:
    def __init__(self, fetcher: Any, publisher: Any, runs: Any, *, topic_telemetry: str, topic_reference: str,
                 producer_id: str, window_seconds: int = 300, max_msgs_per_s: int = 250,
                 clock: Callable[[], float] = time.monotonic, sleep: Callable[[float], None] = time.sleep,
                 now: Callable[[], datetime] = lambda: datetime.now(timezone.utc)) -> None:
        self.fetcher, self.publisher, self.runs = fetcher, publisher, runs
        self.topic_telemetry, self.topic_reference = topic_telemetry, topic_reference
        self.producer_id = producer_id
        self.window_seconds, self.max_msgs_per_s = window_seconds, max_msgs_per_s
        self.clock, self.sleep, self.now = clock, sleep, now

    def run(self, plan: ReplayPlan, control: Control) -> str:
        """Run (or resume) a replay to its end; returns the final status."""
        self.runs.set_status(plan.replay_id, "RUNNING")
        executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="prefetch")
        try:
            self._replay(plan, control, executor)
            return self._finish(plan, "COMPLETED")
        except _Stopped:
            return self._finish(plan, "STOPPED")
        except (DeliveryFailed, FetchFailed) as exc:
            log.error("replay %s failed: %s", plan.replay_id, exc)
            return self._finish(plan, "FAILED", str(exc))
        except Exception as exc:
            log.exception("replay %s crashed", plan.replay_id)
            return self._finish(plan, "FAILED", f"{type(exc).__name__}: {exc}")
        finally:
            executor.shutdown(wait=False, cancel_futures=True)

    def _replay(self, plan: ReplayPlan, control: Control, executor: ThreadPoolExecutor) -> None:
        bucket = TokenBucket(self.max_msgs_per_s, self.clock, self.sleep)
        checkpoint = self.runs.checkpoint(plan.replay_id)
        published = checkpoint.events_published if checkpoint else 0

        reference = self._fetch_with_pause(plan, control, lambda: self.fetcher.reference(plan.session_key))
        if not reference.get("sessions"):
            raise FetchFailed(f"OpenF1 has no session {plan.session_key}")

        windows_done, resume_from = 0, None
        if checkpoint is None or checkpoint.phase == "reference":
            for endpoint, records in reference.items():
                for record in records:
                    self._check_stop(control)
                    self._publish(ENDPOINT_EVENT_TYPE[endpoint], record, self.topic_reference, str(plan.session_key),
                                  plan, bucket)
                    published += 1
            self.publisher.flush()
            self.runs.save_checkpoint(plan.replay_id, phase="car_data", window_end=None, windows_completed=0,
                                      events_published=published)
            log.info("replay %s: %d reference events confirmed", plan.replay_id, published)
        else:
            windows_done, resume_from = checkpoint.windows_completed, checkpoint.window_end

        session = reference["sessions"][0]
        drivers = plan.drivers or sorted(driver["driver_number"] for driver in reference["drivers"])
        windows = session_windows(parse_timestamp(session["date_start"]), parse_timestamp(session["date_end"]),
                                  self.window_seconds, since=plan.since, until=plan.until)
        if resume_from is not None:
            windows = [window for window in windows if window[0] >= resume_from]

        def fetch(window: tuple[datetime, datetime]) -> list[dict[str, Any]]:
            return self.fetcher.car_window(plan.session_key, drivers, *window)

        pacer = Pacer(plan.speed, self.clock, self.sleep, control)
        future = executor.submit(fetch, windows[0]) if windows else None
        index = 0
        while index < len(windows):
            try:
                rows = future.result()
            except SourceUnavailable as exc:
                self._pause_for_source(plan, control, str(exc))
                future = executor.submit(fetch, windows[index])
                continue
            # Prefetch the next window while this one is published (at most two windows in memory).
            future = executor.submit(fetch, windows[index + 1]) if index + 1 < len(windows) else None
            flags: Counter[str] = Counter()
            position = 0
            while position < len(rows):
                self._check_stop(control)
                if control.paused:
                    self._hold(plan, control, pacer)
                    continue
                row = rows[position]
                if plan.mode == "paced":
                    pacer.wait_until(parse_timestamp(row["date"]))
                    if control.paused or control.stopped:
                        continue
                key = f"{plan.session_key}:{row['driver_number']}"
                flags.update(self._publish("car_data", row, self.topic_telemetry, key, plan, bucket))
                published += 1
                position += 1
            self.publisher.flush()
            windows_done += 1
            self.runs.save_checkpoint(plan.replay_id, phase="car_data", window_end=windows[index][1],
                                      windows_completed=windows_done, events_published=published)
            log.info("replay %s: window %d/%d confirmed (%d samples, flags %s)", plan.replay_id, index + 1,
                     len(windows), len(rows), dict(flags) or "none")
            index += 1

    def _publish(self, event_type: str, record: dict[str, Any], topic: str, key: str, plan: ReplayPlan,
                 bucket: TokenBucket) -> set[str]:
        bucket.take()
        event = build_event(event_type, record, payload=fill_missing(event_type, record), producer_id=self.producer_id,
                            replay_id=plan.replay_id, ingested_at=self.now().isoformat(timespec="microseconds"))
        self.publisher.publish(topic, key, event.model_dump_json().encode())
        return quality_flags(event_type, record)

    def _check_stop(self, control: Control) -> None:
        if control.stopped:
            self.publisher.flush()  # confirm what was sent; the checkpoint stays at the last whole window
            raise _Stopped

    def _hold(self, plan: ReplayPlan, control: Control, pacer: Pacer, error: str | None = None) -> None:
        self.publisher.flush()
        self.runs.set_status(plan.replay_id, "PAUSED", error)
        control.wait_while_paused()
        self._check_stop(control)
        self.runs.set_status(plan.replay_id, "RUNNING")
        pacer.reset()

    def _pause_for_source(self, plan: ReplayPlan, control: Control, reason: str) -> None:
        """OpenF1 refused access (e.g. a live session): pause with the reason until resumed or stopped."""
        log.warning("replay %s paused: %s", plan.replay_id, reason)
        control.request_pause()
        self._hold(plan, control, Pacer(plan.speed, self.clock, self.sleep, control), error=reason)

    def _fetch_with_pause(self, plan: ReplayPlan, control: Control, fetch: Callable[[], Any]) -> Any:
        while True:
            try:
                return fetch()
            except SourceUnavailable as exc:
                self._pause_for_source(plan, control, str(exc))

    def _finish(self, plan: ReplayPlan, status: str, error: str | None = None) -> str:
        self.runs.set_status(plan.replay_id, status, error)
        log.info("replay %s finished: %s", plan.replay_id, status)
        return status
