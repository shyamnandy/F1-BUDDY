"""site_settings: the single row of settings the admin changes for every visitor."""

from __future__ import annotations

from typing import Any

import psycopg
from psycopg.rows import dict_row

COLUMNS = ("logo", "favicon")


def get_settings(conn: psycopg.Connection) -> dict[str, Any]:
    with conn.cursor(row_factory=dict_row) as cur:
        return cur.execute("SELECT logo, favicon FROM site_settings").fetchone()


def update_settings(conn: psycopg.Connection, changes: dict[str, str]) -> dict[str, Any]:
    """Sets the given columns (names from COLUMNS only) and returns the whole row."""
    names = [name for name in COLUMNS if name in changes]
    assignments = ", ".join(f"{name} = %({name})s" for name in names)
    with conn.cursor(row_factory=dict_row) as cur:
        return cur.execute(f"UPDATE site_settings SET {assignments}, updated_at = now() RETURNING logo, favicon",
                           {name: changes[name] for name in names}).fetchone()
