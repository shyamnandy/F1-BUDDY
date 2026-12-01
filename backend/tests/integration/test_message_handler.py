"""Batch processing (spec §6.4): validate, persist idempotently with parent stubs, isolate bad rows."""

import json
from datetime import datetime

import psycopg
import pytest

from app.kafka.message_handler import BatchProcessor, Message
from events_factory import REPLAY_ID, car_events, event, load, messages, reference_events

pytestmark = pytest.mark.integration


def count(url, table, where="TRUE"):
    with psycopg.connect(url) as conn:
        return conn.execute(f"SELECT count(*) FROM {table} WHERE {where}").fetchone()[0]


def in_batches(processor, items, size=500):
    results = [processor.process(items[i:i + size]) for i in range(0, len(items), size)]
    return sum(r.inserted for r in results), sum(r.duplicates for r in results)


def test_telemetry_arriving_before_its_session_is_stored_with_parent_stubs(pool, migrated_database):
    result = BatchProcessor(pool).process(messages(car_events(count=3)))

    assert (result.inserted, result.duplicates, result.dead_letters) == (3, 0, [])
    assert count(migrated_database, "telemetry") == 3
    assert count(migrated_database, "sessions", "session_key = 11377 AND session_name IS NULL") == 1
    assert count(migrated_database, "session_drivers", "session_key = 11377 AND driver_number = 3") == 1


def test_every_reference_event_type_is_stored(pool, migrated_database):
    inserted, _ = in_batches(BatchProcessor(pool), messages(reference_events(), topic="f1.session.reference"))

    assert count(migrated_database, "sessions", "session_name = 'Race'") == 1
    assert count(migrated_database, "session_drivers", "name_acronym IS NOT NULL") == 22
    assert (count(migrated_database, "laps"), count(migrated_database, "stints")) == (983, 58)
    assert (count(migrated_database, "race_control_messages"), count(migrated_database, "weather")) == (141, 168)
    assert count(migrated_database, "pit_stops") == 36
    assert count(migrated_database, "session_results") == 22
    assert count(migrated_database, "session_results", "position = 1 AND driver_number = 63") == 1  # Russell won
    assert count(migrated_database, "session_results", "driver_number = 3 AND gap_to_leader_s = 0.196") == 1
    # Bottas retired but covered enough distance to be classified 16th; Norris retired unclassified.
    assert count(migrated_database, "session_results", "driver_number = 77 AND dnf AND position = 16") == 1
    assert count(migrated_database, "session_results", "driver_number = 1 AND dnf AND position IS NULL") == 1
    # Real stops carry stop_duration; pit-lane passes and unknowns stay NULL until analytics decides.
    assert count(migrated_database, "pit_stops", "is_stop") == 17
    assert count(migrated_database, "pit_stops", "is_stop IS NULL") == 19
    assert inserted > 1300


def test_a_corrected_lap_updates_its_row_without_a_new_one(pool, migrated_database):
    lap = next(r for r in load("laps.json") if r["driver_number"] == 3 and r["lap_number"] == 28)
    processor = BatchProcessor(pool)
    processor.process(messages([event("lap", lap)], topic="f1.session.reference"))

    result = processor.process(messages([event("lap", {**lap, "lap_duration": 107.5})], topic="f1.session.reference",
                                        first_offset=1))

    assert (result.inserted, result.duplicates) == (0, 1)
    with psycopg.connect(migrated_database) as conn:
        assert conn.execute("SELECT lap_duration FROM laps WHERE driver_number = 3 AND lap_number = 28").fetchone() == (107.5,)


def test_the_same_key_twice_in_one_batch_keeps_the_later_value(pool, migrated_database):
    lap = next(r for r in load("laps.json") if r["driver_number"] == 3 and r["lap_number"] == 28)
    batch = messages([event("lap", lap), event("lap", {**lap, "lap_duration": 108.0})], topic="f1.session.reference")

    result = BatchProcessor(pool).process(batch)

    assert (result.inserted, result.duplicates) == (1, 1)
    with psycopg.connect(migrated_database) as conn:
        assert conn.execute("SELECT lap_duration FROM laps WHERE driver_number = 3 AND lap_number = 28").fetchone() == (108.0,)


def test_duplicate_delivery_creates_no_rows_and_is_counted(pool, migrated_database):
    batch = messages(car_events(count=100) + reference_events()[:50])
    processor = BatchProcessor(pool)
    first = processor.process(batch)
    rows_after_first = count(migrated_database, "telemetry"), count(migrated_database, "laps")

    second = processor.process(batch)

    assert (count(migrated_database, "telemetry"), count(migrated_database, "laps")) == rows_after_first
    assert (second.inserted, second.duplicates) == (0, 150)
    with psycopg.connect(migrated_database) as conn:
        assert conn.execute("SELECT processed, inserted, duplicates FROM replay_progress").fetchone() == (
            300, first.inserted, 300 - first.inserted)


def test_malformed_messages_become_dead_letters_and_the_rest_persist(pool, migrated_database):
    good = car_events(count=4)
    bad_type = {**good[1], "event_type": "location"}
    batch = messages([good[0], bad_type, good[2], good[3]])
    batch.insert(2, Message("f1.telemetry.raw", 0, 99, b"11377:3", b"not json"))

    result = BatchProcessor(pool).process(batch)

    assert [(d.message.offset, d.error_type) for d in result.dead_letters] == [(1, "ValidationError"), (99, "JSONDecodeError")]
    assert count(migrated_database, "telemetry") == 3


def test_a_row_the_database_rejects_is_isolated_and_the_rest_persist(pool, migrated_database):
    events = car_events(count=20)
    events[13] = {**events[13], "payload": {**events[13]["payload"], "speed": 40000}}  # smallint overflow

    result = BatchProcessor(pool).process(messages(events))

    assert result.inserted == 19
    assert [(d.message.offset, d.error_type) for d in result.dead_letters] == [(13, "NumericValueOutOfRange")]
    assert count(migrated_database, "telemetry") == 19


def test_progress_is_kept_per_replay_and_partition_with_placeholders_counted(pool, migrated_database):
    p0 = car_events(driver=3, count=10)
    p1 = car_events(driver=63, count=5)
    p1[2] = {**p1[2], "payload": {**p1[2]["payload"], "brake": 104, "throttle": 104}}
    batch = messages(p0, partition=0) + messages(p1, partition=1, first_offset=100)

    BatchProcessor(pool).process(batch)

    with psycopg.connect(migrated_database) as conn:
        rows = conn.execute("SELECT kafka_partition, processed, inserted, duplicates, placeholders, "
                            "latest_source_timestamp FROM replay_progress WHERE replay_id = %s ORDER BY 1",
                            (REPLAY_ID,)).fetchall()
    assert [row[:5] for row in rows] == [(0, 10, 10, 0, 0), (1, 5, 5, 0, 1)]
    assert rows[0][5] == datetime.fromisoformat(p0[-1]["source_timestamp"])
    assert rows[1][5] == datetime.fromisoformat(p1[-1]["source_timestamp"])
