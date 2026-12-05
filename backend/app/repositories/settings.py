"""site_settings: the single row of settings the admin changes for every visitor."""

from __future__ import annotations

import psycopg


def get_logo(conn: psycopg.Connection) -> str:
    return conn.execute("SELECT logo FROM site_settings").fetchone()[0]


def set_logo(conn: psycopg.Connection, logo: str) -> str:
    return conn.execute("UPDATE site_settings SET logo = %s, updated_at = now() RETURNING logo", (logo,)).fetchone()[0]
