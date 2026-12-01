-- The official classification (OpenF1 session_result): finishing position, laps, gap, retirements and points,
-- penalties included. Lap timing alone can't give this: in the MVP race it put the winner second (timestamps
-- jitter by about 0.3 s) and missed a time penalty (verification notes section 12).
CREATE TABLE session_results (
    session_key     integer  NOT NULL,
    driver_number   smallint NOT NULL,
    position        smallint,          -- null for a car not classified (retired, did not start, disqualified)
    number_of_laps  smallint,
    points          real,
    dnf             boolean,
    dns             boolean,
    dsq             boolean,
    duration_s      double precision,  -- race time, when OpenF1 gives one number
    gap_to_leader_s double precision,  -- when the gap is a number of seconds
    gap_to_leader   text,              -- when it is not ("+1 LAP", or several values for qualifying parts)
    PRIMARY KEY (session_key, driver_number),
    FOREIGN KEY (session_key, driver_number) REFERENCES session_drivers ON DELETE CASCADE
);
