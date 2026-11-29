"""Apply numbered SQL migrations in order, once each, each in its own transaction.

    python -m app.database.migrate        # uses $DATABASE_URL

Files are named NNNN_description.sql in backend/migrations/. Applied versions are
recorded in schema_migrations, so the same files run on local Postgres, in CI and
on Supabase.
"""

from __future__ import annotations

import os
import re
import sys
from pathlib import Path

import psycopg

MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "migrations"
MIGRATION_FILE = re.compile(r"^(\d{4}_\w+)\.sql$")


def migration_files(directory: Path) -> list[tuple[str, Path]]:
    found = [(match.group(1), path) for path in directory.iterdir() if (match := MIGRATION_FILE.match(path.name))]
    return sorted(found)


def apply_migrations(conninfo: str, directory: Path = MIGRATIONS_DIR) -> list[str]:
    """Apply every migration in `directory` not yet recorded; return the versions applied."""
    applied: list[str] = []
    # Autocommit, so each `conn.transaction()` below is a real transaction rather than a savepoint.
    with psycopg.connect(conninfo, autocommit=True) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations ("
            " version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
        )
        done = {row[0] for row in conn.execute("SELECT version FROM schema_migrations")}
        for version, path in migration_files(directory):
            if version in done:
                continue
            with conn.transaction():
                conn.execute(path.read_text(encoding="utf-8"))
                conn.execute("INSERT INTO schema_migrations (version) VALUES (%s)", (version,))
            applied.append(version)
    return applied


def main() -> int:
    url = os.environ.get("DATABASE_URL")
    if not url:
        print("DATABASE_URL is not set.", file=sys.stderr)
        return 2
    applied = apply_migrations(url)
    print(f"Applied {len(applied)} migration(s): {', '.join(applied) or 'none pending'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
