-- Turn numbers for braking zones (spec §9.4). Loaded from the circuit data OpenF1 links to
-- (meetings.circuit_info_url, MultiViewer) by `python -m app.analytics.corners --session <key>`.
-- The raw file is never committed (its licence is unknown); only these derived rows are stored.
CREATE TABLE circuit_corners (
    circuit_key    integer          NOT NULL,
    year           smallint         NOT NULL,
    corner_number  smallint         NOT NULL,
    letter         text             NOT NULL DEFAULT '',
    distance_m     double precision NOT NULL,  -- along the lap, on the circuit data's own scale
    track_length_m double precision NOT NULL,  -- length of the circuit data's outline
    source         text             NOT NULL,
    loaded_at      timestamptz      NOT NULL DEFAULT now(),
    PRIMARY KEY (circuit_key, year, corner_number, letter)
);
