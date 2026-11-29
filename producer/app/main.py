"""Producer entry point (spec §7.3).

    python -m app.main worker
        Polls producer_commands every 2 s and runs the replays they ask for (Render and Compose).
    python -m app.main run --session 11377 --mode backfill [--drivers 3,63] [--speed 1] [--from ISO] [--until ISO]
        Runs one replay in the foreground and exits (laptop backfills). Still registers in producer_runs,
        so the one-active-run rule applies across machines.
"""

from __future__ import annotations

import argparse
import json
import logging
import signal
import sys
import threading
import time
import uuid
from datetime import datetime
from typing import Any, Callable, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator
from psycopg_pool import ConnectionPool

from app.command_queue import Command, CommandQueue, CommandResult
from app.replay_engine import Control, ReplayEngine, ReplayPlan, effective_speed
from app.run_repository import RESUMABLE, ActiveRunExists, RunRepository

log = logging.getLogger("app.main")

VERSION = "0.2.0"
FULL_GRID = 22  # 2026 grid size, for clamping the speed when no driver subset is given
POLL_SECONDS = 2
HEARTBEAT_SECONDS = 10


class StartArgs(BaseModel):
    """Arguments of a `start` command (and of `run` on the command line)."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    session_key: int
    mode: Literal["paced", "backfill"] = "paced"
    speed: float = Field(1.0, gt=0, le=100)
    drivers: list[int] | None = Field(None, min_length=1)
    since: datetime | None = Field(None, alias="from")
    until: datetime | None = None

    @model_validator(mode="after")
    def _range(self) -> StartArgs:
        for value in (self.since, self.until):
            if value is not None and value.tzinfo is None:
                raise ValueError("from/until need a timezone")
        if self.since and self.until and self.since >= self.until:
            raise ValueError("from must be before until")
        return self


class Worker:
    def __init__(self, *, pool: ConnectionPool, fetcher: Any, publisher: Any, producer_id: str, topic_telemetry: str,
                 topic_reference: str, window_seconds: int, max_msgs_per_s: int,
                 clock: Callable[[], float] = time.monotonic, sleep: Callable[[float], None] = time.sleep) -> None:
        self.runs = RunRepository(pool)
        self.queue = CommandQueue(pool)
        self.engine = ReplayEngine(fetcher, publisher, self.runs, topic_telemetry=topic_telemetry,
                                   topic_reference=topic_reference, producer_id=producer_id,
                                   window_seconds=window_seconds, max_msgs_per_s=max_msgs_per_s,
                                   clock=clock, sleep=sleep)
        self.producer_id, self.max_msgs_per_s = producer_id, max_msgs_per_s
        self.clock, self.sleep = clock, sleep
        self._thread: threading.Thread | None = None
        self._control: Control | None = None
        self._replay_id: uuid.UUID | None = None
        self._last_heartbeat: float | None = None

    @property
    def active(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    def startup(self) -> None:
        for replay_id in self.runs.mark_interrupted(self.producer_id):
            log.warning("replay %s was left active by a previous process; marked INTERRUPTED", replay_id)

    def tick(self) -> None:
        self.queue.expire_stale()
        self.queue.process_next(self.handle)
        if self._last_heartbeat is None or self.clock() - self._last_heartbeat >= HEARTBEAT_SECONDS:
            state = "idle" if not self.active else ("PAUSED" if self._control.paused else "RUNNING")
            self.queue.heartbeat(self.producer_id, mode="worker", state=state,
                                 active_replay_id=self._replay_id if self.active else None, version=VERSION)
            self._last_heartbeat = self.clock()

    def run_forever(self) -> None:
        self.startup()
        log.info("producer %s ready (worker mode)", self.producer_id)
        while True:
            try:
                self.tick()
            except Exception:  # e.g. a database blip: log, keep polling
                log.exception("worker tick failed")
            self.sleep(POLL_SECONDS)

    def join(self, timeout: float | None = None) -> None:
        if self._thread is not None:
            self._thread.join(timeout)

    def handle(self, command: Command) -> CommandResult:
        handler = {"start": self._start, "pause": self._pause, "resume": self._resume, "stop": self._stop}.get(command.command)
        if handler is None:
            return "rejected", None, f"unknown command {command.command!r}"
        return handler(command.args)

    def _start(self, args: dict[str, Any]) -> CommandResult:
        if self.active:
            return "rejected", None, "a replay is already active"
        try:
            start = StartArgs.model_validate(args)
        except ValidationError as exc:
            return "rejected", None, "invalid start arguments: " + "; ".join(
                f"{'.'.join(map(str, e['loc'])) or 'args'}: {e['msg']}" for e in exc.errors())
        speed = effective_speed(start.speed, len(start.drivers) if start.drivers else FULL_GRID, self.max_msgs_per_s)
        replay_id = uuid.uuid4()
        try:
            self.runs.create(replay_id=replay_id, producer_id=self.producer_id, session_key=start.session_key,
                             mode=start.mode, requested_speed=start.speed, effective_speed=speed, drivers=start.drivers,
                             range_start=start.since, range_end=start.until)
        except ActiveRunExists:
            return "rejected", None, "a replay is already active"
        self._launch(ReplayPlan(replay_id, start.session_key, start.mode, speed, start.drivers, start.since, start.until))
        return "accepted", {"replay_id": str(replay_id), "effective_speed": speed}, None

    def _pause(self, args: dict[str, Any]) -> CommandResult:
        if not self.active or self._control.paused:
            return "rejected", None, "no running replay to pause"
        self._control.request_pause()
        return "accepted", {"replay_id": str(self._replay_id)}, None

    def _stop(self, args: dict[str, Any]) -> CommandResult:
        if not self.active:
            return "rejected", None, "no active replay to stop"
        self._control.request_stop()
        return "accepted", {"replay_id": str(self._replay_id)}, None

    def _resume(self, args: dict[str, Any]) -> CommandResult:
        if self.active:
            if not self._control.paused:
                return "rejected", None, "the active replay is not paused"
            self._control.request_resume()
            return "accepted", {"replay_id": str(self._replay_id)}, None
        try:
            run = self.runs.get(uuid.UUID(args["replay_id"])) if args.get("replay_id") else self.runs.latest_resumable()
        except ValueError:
            return "rejected", None, "replay_id is not a valid UUID"
        if run is None or run.status not in RESUMABLE:
            return "rejected", None, "no stopped, failed or interrupted replay to resume"
        try:
            self.runs.restart(run.replay_id)
        except ActiveRunExists:
            return "rejected", None, "a replay is already active"
        speed = run.effective_speed or 1.0
        self._launch(ReplayPlan(run.replay_id, run.session_key, run.mode, speed, run.drivers, run.range_start, run.range_end))
        return "accepted", {"replay_id": str(run.replay_id), "effective_speed": speed}, None

    def _launch(self, plan: ReplayPlan) -> None:
        self._control = Control(sleep=self.sleep)
        self._replay_id = plan.replay_id
        self._thread = threading.Thread(target=self.engine.run, args=(plan, self._control),
                                        name=f"replay-{plan.replay_id}", daemon=True)
        self._thread.start()


class JsonFormatter(logging.Formatter):
    """Structured JSON logs (spec §14)."""

    def format(self, record: logging.LogRecord) -> str:
        entry = {"ts": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"), "level": record.levelname,
                 "logger": record.name, "msg": record.getMessage()}
        if record.exc_info:
            entry["exc"] = self.formatException(record.exc_info)
        return json.dumps(entry)


def main(argv: list[str] | None = None) -> int:
    from app.config import Settings
    from app.fetcher import Fetcher
    from app.kafka_producer import KafkaPublisher, client_config, connection_config, missing_topics
    from app.openf1_client import OpenF1Client

    parser = argparse.ArgumentParser(prog="python -m app.main", description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="mode", required=True)
    sub.add_parser("worker")
    run_parser = sub.add_parser("run")
    run_parser.add_argument("--session", type=int, required=True)
    run_parser.add_argument("--mode", choices=["paced", "backfill"], default="backfill")
    run_parser.add_argument("--speed", type=float, default=1.0)
    run_parser.add_argument("--drivers", help="comma-separated driver numbers (default: all)")
    run_parser.add_argument("--from", dest="since")
    run_parser.add_argument("--until")
    args = parser.parse_args(argv)

    handler = logging.StreamHandler()
    handler.setFormatter(JsonFormatter())
    logging.basicConfig(level=logging.INFO, handlers=[handler])

    settings = Settings.from_env()
    absent = missing_topics(connection_config(**settings.kafka_connection()),
                            [settings.topic_telemetry, settings.topic_reference])
    if absent:
        log.error("Kafka topics missing: %s. Create them first (infrastructure/kafka/topics.md).", ", ".join(absent))
        return 2

    pool = ConnectionPool(settings.database_url, min_size=1, max_size=2, open=True,
                          kwargs={"application_name": f"f1-producer-{settings.producer_id}"})
    publisher = KafkaPublisher(client_config(**settings.kafka_connection()))
    fetcher = Fetcher(OpenF1Client(settings.openf1_base_url))
    common = dict(producer_id=settings.producer_id, topic_telemetry=settings.topic_telemetry,
                  topic_reference=settings.topic_reference, window_seconds=settings.fetch_window_seconds,
                  max_msgs_per_s=settings.max_publish_msgs_per_s)

    if args.mode == "worker":
        Worker(pool=pool, fetcher=fetcher, publisher=publisher, **common).run_forever()
        return 0

    try:
        start = StartArgs.model_validate({
            "session_key": args.session, "mode": args.mode, "speed": args.speed,
            "drivers": [int(d) for d in args.drivers.split(",")] if args.drivers else None,
            "from": args.since, "until": args.until})
    except ValidationError as exc:
        log.error("invalid arguments: %s", exc)
        return 2
    runs = RunRepository(pool)
    speed = effective_speed(start.speed, len(start.drivers) if start.drivers else FULL_GRID, settings.max_publish_msgs_per_s)
    replay_id = uuid.uuid4()
    try:
        runs.create(replay_id=replay_id, producer_id=settings.producer_id, session_key=start.session_key, mode=start.mode,
                    requested_speed=start.speed, effective_speed=speed, drivers=start.drivers,
                    range_start=start.since, range_end=start.until)
    except ActiveRunExists:
        log.error("another replay is already active; stop it first")
        return 1
    control = Control()
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: control.request_stop())
    engine = ReplayEngine(fetcher, publisher, runs, topic_telemetry=settings.topic_telemetry,
                          topic_reference=settings.topic_reference, producer_id=settings.producer_id,
                          window_seconds=settings.fetch_window_seconds, max_msgs_per_s=settings.max_publish_msgs_per_s)
    status = engine.run(ReplayPlan(replay_id, start.session_key, start.mode, speed, start.drivers, start.since, start.until),
                        control)
    log.info("replay %s: %s", replay_id, status)
    return 0 if status == "COMPLETED" else 1


if __name__ == "__main__":
    sys.exit(main())
