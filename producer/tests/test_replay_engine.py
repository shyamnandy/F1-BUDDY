"""The replay engine (spec §7): windows, delivery-confirmed checkpoints, pause/stop/resume, pacing, rate cap."""

import uuid
from datetime import datetime

import pytest

from app.openf1_client import SourceUnavailable
from app.replay_engine import Control, ReplayEngine, ReplayPlan, TokenBucket, effective_speed
from app.run_repository import RunRepository
from fixture_source import REFERENCE_RECORDS, SINCE, UNTIL, FixtureFetcher, RecordingPublisher, car_rows

TELEMETRY, REFERENCE = "f1.telemetry.raw", "f1.session.reference"
WINDOW_1_END = datetime.fromisoformat("2026-09-26T11:57:25.352000+00:00")
EXPECTED_SAMPLES = len(car_rows(3)) + len(car_rows(63))


class FakeTime:
    def __init__(self, on_sleep=None):
        self.now = 1000.0
        self.on_sleep = on_sleep

    def clock(self):
        return self.now

    def sleep(self, seconds):
        self.now += seconds
        if self.on_sleep:
            self.on_sleep()


def setup(pool, publisher=None, fetcher=None, mode="backfill", speed=1.0, fake=None):
    runs = RunRepository(pool)
    replay_id = uuid.uuid4()
    runs.create(replay_id=replay_id, producer_id="producer-test", session_key=11377, mode=mode,
                requested_speed=speed, effective_speed=speed, drivers=[3, 63], range_start=SINCE, range_end=UNTIL)
    fake = fake or FakeTime()
    engine = ReplayEngine(fetcher or FixtureFetcher(), publisher or RecordingPublisher(), runs,
                          topic_telemetry=TELEMETRY, topic_reference=REFERENCE, producer_id="producer-test",
                          window_seconds=300, max_msgs_per_s=250, clock=fake.clock, sleep=fake.sleep)
    plan = ReplayPlan(replay_id=replay_id, session_key=11377, mode=mode, speed=speed, drivers=[3, 63],
                      since=SINCE, until=UNTIL)
    return engine, plan, runs, Control(sleep=fake.sleep)


pytestmark = pytest.mark.integration


def test_backfill_publishes_reference_then_every_sample_and_completes(pool):
    publisher = RecordingPublisher()
    engine, plan, runs, control = setup(pool, publisher)

    assert engine.run(plan, control) == "COMPLETED"

    telemetry = publisher.on(TELEMETRY)
    assert len(publisher.on(REFERENCE)) == REFERENCE_RECORDS
    assert len(telemetry) == EXPECTED_SAMPLES
    assert {key for _, key, _ in telemetry} == {"11377:3", "11377:63"}
    for driver_key in ("11377:3", "11377:63"):
        dates = [datetime.fromisoformat(e["source_timestamp"]) for _, k, e in telemetry if k == driver_key]
        assert dates == sorted(dates)
    assert all(SINCE <= datetime.fromisoformat(e["source_timestamp"]) < UNTIL for _, _, e in telemetry)
    assert {e["replay_id"] for _, _, e in publisher.messages} == {str(plan.replay_id)}

    checkpoint = runs.checkpoint(plan.replay_id)
    assert (checkpoint.windows_completed, checkpoint.window_end) == (2, UNTIL)
    assert runs.get(plan.replay_id).status == "COMPLETED"
    assert runs.get(plan.replay_id).events_published == REFERENCE_RECORDS + EXPECTED_SAMPLES


def test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(pool):
    # Flushes: 1 = reference data, 2 = window 1, 3 = window 2 (fails).
    engine, plan, runs, control = setup(pool, RecordingPublisher(fail_flush=3))

    assert engine.run(plan, control) == "FAILED"

    run = runs.get(plan.replay_id)
    assert "Not enough in-sync replicas" in run.error
    checkpoint = runs.checkpoint(plan.replay_id)
    assert (checkpoint.windows_completed, checkpoint.window_end) == (1, WINDOW_1_END)


def test_a_restarted_run_continues_after_its_checkpoint(pool):
    engine, plan, runs, control = setup(pool, RecordingPublisher(fail_flush=3))
    engine.run(plan, control)

    runs.restart(plan.replay_id)
    second = RecordingPublisher()
    engine.publisher = second
    assert engine.run(plan, Control(sleep=lambda s: None)) == "COMPLETED"

    # Reference data was already confirmed; only window 2 is sent again.
    assert second.on(REFERENCE) == []
    window_2 = [row for row in car_rows(3) + car_rows(63) if datetime.fromisoformat(row["date"]) >= WINDOW_1_END]
    assert len(second.on(TELEMETRY)) == len(window_2)
    assert runs.checkpoint(plan.replay_id).windows_completed == 2


def test_stop_mid_window_confirms_what_was_sent_and_keeps_the_last_whole_window(pool):
    fifty_into_window_2 = len(car_rows(3, until=WINDOW_1_END)) + len(car_rows(63, until=WINDOW_1_END)) + 50

    def stop_in_window_2(publisher):
        if len(publisher.on(TELEMETRY)) == fifty_into_window_2:
            control.request_stop()

    publisher = RecordingPublisher(on_publish=stop_in_window_2)
    engine, plan, runs, control = setup(pool, publisher)

    assert engine.run(plan, control) == "STOPPED"

    assert publisher.flushes == 3  # reference, window 1, then the partial window before stopping
    assert runs.checkpoint(plan.replay_id).windows_completed == 1
    assert runs.get(plan.replay_id).status == "STOPPED"


def test_pause_holds_the_position_and_resume_loses_and_repeats_nothing(pool):
    seen_while_paused = []

    def pause_after_100(publisher):
        if len(publisher.on(TELEMETRY)) == 100:
            control.request_pause()

    def resume_on_first_sleep_while_paused():
        if control.paused:
            seen_while_paused.append(runs.get(plan.replay_id).status)
            control.request_resume()

    publisher = RecordingPublisher(on_publish=pause_after_100)
    engine, plan, runs, control = setup(pool, publisher, fake=FakeTime(on_sleep=resume_on_first_sleep_while_paused))

    assert engine.run(plan, control) == "COMPLETED"

    assert seen_while_paused == ["PAUSED"]
    ids = [event["event_id"] for _, _, event in publisher.on(TELEMETRY)]
    assert len(ids) == EXPECTED_SAMPLES and len(set(ids)) == EXPECTED_SAMPLES


def test_a_locked_out_source_pauses_with_the_reason_and_is_retried_on_resume(pool):
    reasons = []

    class LockedOutOnce(FixtureFetcher):
        def car_window(self, session_key, drivers, start, end):
            if not reasons and not getattr(self, "failed", False):
                self.failed = True
                raise SourceUnavailable("OpenF1 returned 401: Live F1 session in progress.")
            return super().car_window(session_key, drivers, start, end)

    def resume_when_paused():
        if control.paused:
            run = runs.get(plan.replay_id)
            reasons.append((run.status, run.error))
            control.request_resume()

    engine, plan, runs, control = setup(pool, fetcher=LockedOutOnce(), fake=FakeTime(on_sleep=resume_when_paused))

    assert engine.run(plan, control) == "COMPLETED"
    assert reasons == [("PAUSED", "OpenF1 returned 401: Live F1 session in progress.")]
    assert runs.get(plan.replay_id).error is None


def test_paced_replay_releases_samples_at_source_intervals_divided_by_speed(pool):
    fake = FakeTime()
    publisher = RecordingPublisher(clock=fake.clock)
    engine, plan, runs, control = setup(pool, publisher, mode="paced", speed=2.0, fake=fake)

    engine.run(plan, control)

    telemetry_times = publisher.publish_times[REFERENCE_RECORDS:]
    first, last = car_rows(3)[0]["date"], max(car_rows(3)[-1]["date"], car_rows(63)[-1]["date"])
    source_span = (datetime.fromisoformat(last) - datetime.fromisoformat(first)).total_seconds()
    wall_span = telemetry_times[-1] - telemetry_times[0]
    assert wall_span == pytest.approx(source_span / 2.0, abs=0.6)


# ------------------------------------------------------------------ speed and rate cap (no database)

@pytest.mark.parametrize(("requested", "drivers", "expected"), [
    (5.0, 22, 2.99),   # a full 2026 grid: 250 / (22 x 3.8 Hz)
    (5.0, 2, 5.0),     # two drivers fit easily
    (40.0, 2, 32.89),
])
def test_requested_speed_is_clamped_to_the_publish_cap(requested, drivers, expected):
    assert effective_speed(requested, drivers, cap=250) == expected


def test_token_bucket_holds_publishing_to_the_rate_cap():
    fake = FakeTime()
    bucket = TokenBucket(rate=250, clock=fake.clock, sleep=fake.sleep)
    start = fake.now

    for _ in range(750):
        bucket.take()

    # One second of burst, then 250 per second: 750 messages need at least 2 seconds.
    assert fake.now - start == pytest.approx(2.0, abs=0.05)
