-- Anomaly detection runs (spec §10).
-- summary: what a completed run covered (drivers and laps analysed, drivers skipped and why, counts by type
-- and severity), so "no anomalies" can be told apart from "not analysed".
ALTER TABLE anomaly_runs ADD COLUMN summary jsonb NOT NULL DEFAULT '{}'::jsonb;

-- At most one RUNNING run per session: a second request gets 409 instead of starting a duplicate run.
CREATE UNIQUE INDEX anomaly_runs_one_running ON anomaly_runs (session_key) WHERE status = 'RUNNING';
