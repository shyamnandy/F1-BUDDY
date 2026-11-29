-- A replay can cover part of the session (start command args "from"/"until", clamped to the session window).
ALTER TABLE producer_runs ADD COLUMN range_start timestamptz;
ALTER TABLE producer_runs ADD COLUMN range_end timestamptz;
-- Which producer owns the run, so a restarting worker marks only its own runs INTERRUPTED,
-- never a backfill running on a laptop at the same time.
ALTER TABLE producer_runs ADD COLUMN producer_id text;
