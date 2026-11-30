"""python -m app.anomaly_detection.run --session <key> (spec §10), on the synthetic race."""

import pytest

from app.anomaly_detection import detector, run
from synthetic_race import SESSION

pytestmark = pytest.mark.integration


@pytest.fixture
def database(synthetic_race_db, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", synthetic_race_db[0])


def test_the_command_runs_detection_and_reports_what_it_found(database, capsys):
    assert run.main(["--session", str(SESSION)]) == 0
    out = capsys.readouterr().out
    assert f"session {SESSION}" in out and "COMPLETED" in out
    assert "8 anomalies in 16 clean laps of 2 drivers" in out
    assert "TRE (3): 4 clean laps; a baseline needs at least 5" in out


def test_a_failed_run_exits_non_zero_with_its_error(database, monkeypatch, capsys):
    def broken(*args, **kwargs):
        raise RuntimeError("synthetic failure")

    monkeypatch.setattr(detector, "detect_driver", broken)
    assert run.main(["--session", str(SESSION)]) == 1
    assert "FAILED" in capsys.readouterr().out


def test_an_unknown_session_is_reported(database, capsys):
    assert run.main(["--session", "424242"]) == 2
    assert "424242" in capsys.readouterr().err


def test_the_database_url_is_required(monkeypatch, capsys):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    assert run.main(["--session", str(SESSION)]) == 2
    assert "DATABASE_URL" in capsys.readouterr().err
