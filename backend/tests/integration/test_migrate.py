"""The migration runner applies numbered SQL files once each, in order, atomically."""

import psycopg
import pytest

from app.database.migrate import apply_migrations

pytestmark = pytest.mark.integration


def write(directory, name, text):
    (directory / name).write_text(text, encoding="utf-8")


def recorded_versions(url):
    with psycopg.connect(url) as conn:
        return [row[0] for row in conn.execute("SELECT version FROM schema_migrations ORDER BY version")]


def test_applies_pending_migrations_in_numeric_order_and_records_them(empty_database, tmp_path):
    # Written out of order on purpose: 0002 fails if it runs before 0001.
    write(tmp_path, "0002_add_label.sql", "ALTER TABLE things ADD COLUMN label text;")
    write(tmp_path, "0001_create_things.sql", "CREATE TABLE things (id int PRIMARY KEY);")

    applied = apply_migrations(empty_database, tmp_path)

    assert applied == ["0001_create_things", "0002_add_label"]
    assert recorded_versions(empty_database) == ["0001_create_things", "0002_add_label"]
    with psycopg.connect(empty_database) as conn:
        columns = [row[0] for row in conn.execute(
            "SELECT column_name FROM information_schema.columns WHERE table_name = 'things' ORDER BY ordinal_position")]
    assert columns == ["id", "label"]


def test_already_applied_migrations_are_skipped(empty_database, tmp_path):
    write(tmp_path, "0001_create_things.sql", "CREATE TABLE things (id int PRIMARY KEY);")
    apply_migrations(empty_database, tmp_path)

    # Re-running 0001 would fail with "relation already exists".
    write(tmp_path, "0002_add_label.sql", "ALTER TABLE things ADD COLUMN label text;")
    assert apply_migrations(empty_database, tmp_path) == ["0002_add_label"]
    assert apply_migrations(empty_database, tmp_path) == []


def test_failed_migration_is_rolled_back_and_not_recorded(empty_database, tmp_path):
    write(tmp_path, "0001_create_things.sql", "CREATE TABLE things (id int PRIMARY KEY);")
    write(tmp_path, "0002_broken.sql", "CREATE TABLE half_done (id int);\nSELECT no_such_function();")

    with pytest.raises(psycopg.Error):
        apply_migrations(empty_database, tmp_path)

    assert recorded_versions(empty_database) == ["0001_create_things"]
    with psycopg.connect(empty_database) as conn:
        assert conn.execute("SELECT to_regclass('half_done')").fetchone()[0] is None


def test_files_that_are_not_numbered_sql_are_ignored(empty_database, tmp_path):
    write(tmp_path, "0001_create_things.sql", "CREATE TABLE things (id int PRIMARY KEY);")
    write(tmp_path, "README.md", "this is not SQL")
    write(tmp_path, "draft.sql", "this is not SQL either")

    assert apply_migrations(empty_database, tmp_path) == ["0001_create_things"]
