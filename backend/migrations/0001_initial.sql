-- MVP schema (spec §8.2). Raw SQL, no ORM.
-- Telemetry and reference tables are written by the consumer; the producer writes only
-- the control-plane tables (producer_commands, producer_status, producer_runs, replay_checkpoints).

-- ---------------------------------------------------------------- reference data

-- Every column except the key is nullable, so the consumer can insert a stub row before
-- the full session event arrives (reference and telemetry travel on different topics).
CREATE TABLE sessions (
    session_key        integer PRIMARY KEY,
    meeting_key        integer,
    session_name       text,
    session_type       text,
    date_start         timestamptz,
    date_end           timestamptz,
    year               smallint,
    location           text,
    country_name       text,
    circuit_key        integer,
    circuit_short_name text,
    gmt_offset         text,
    updated_at         timestamptz NOT NULL DEFAULT now()
);

-- Name, team and colour are per session in OpenF1.
CREATE TABLE session_drivers (
    session_key    integer  NOT NULL REFERENCES sessions (session_key) ON DELETE CASCADE,
    driver_number  smallint NOT NULL,
    name_acronym   text,
    full_name      text,
    broadcast_name text,
    first_name     text,
    last_name      text,
    team_name      text,
    team_colour    text,
    headshot_url   text,
    PRIMARY KEY (session_key, driver_number)
);

-- Raw values are stored as received, including placeholders (brake/throttle 104, n_gear > 8);
-- analytics treat those as missing (spec §5). drs is null for 2026 sessions.
CREATE TABLE telemetry (
    event_id      uuid        PRIMARY KEY,
    session_key   integer     NOT NULL,
    driver_number smallint    NOT NULL,
    date          timestamptz NOT NULL,
    speed         smallint,
    rpm           smallint,
    throttle      smallint,
    brake         smallint,
    n_gear        smallint,
    drs           smallint,
    replay_id     uuid        NOT NULL,
    ingested_at   timestamptz NOT NULL,
    FOREIGN KEY (session_key, driver_number) REFERENCES session_drivers ON DELETE CASCADE
);
CREATE INDEX telemetry_session_driver_date ON telemetry (session_key, driver_number, date);

CREATE TABLE laps (
    session_key       integer  NOT NULL,
    driver_number     smallint NOT NULL,
    lap_number        smallint NOT NULL,
    date_start        timestamptz,
    lap_duration      double precision,
    duration_sector_1 double precision,
    duration_sector_2 double precision,
    duration_sector_3 double precision,
    i1_speed          smallint,
    i2_speed          smallint,
    st_speed          smallint,
    is_pit_out_lap    boolean,
    PRIMARY KEY (session_key, driver_number, lap_number),
    FOREIGN KEY (session_key, driver_number) REFERENCES session_drivers ON DELETE CASCADE
);

CREATE TABLE stints (
    session_key       integer  NOT NULL,
    driver_number     smallint NOT NULL,
    stint_number      smallint NOT NULL,
    compound          text,
    lap_start         smallint,
    lap_end           smallint,
    tyre_age_at_start smallint,
    PRIMARY KEY (session_key, driver_number, stint_number),
    FOREIGN KEY (session_key, driver_number) REFERENCES session_drivers ON DELETE CASCADE
);

-- lap_number is the in-lap; date is on the pit-exit side. is_stop separates real stops from
-- pit-lane passes ("ALL CARS THROUGH THE PIT LANE"); null until it has been determined.
CREATE TABLE pit_stops (
    session_key   integer     NOT NULL,
    driver_number smallint    NOT NULL,
    date          timestamptz NOT NULL,
    lap_number    smallint,
    lane_duration double precision,
    stop_duration double precision,
    is_stop       boolean,
    PRIMARY KEY (session_key, driver_number, date),
    FOREIGN KEY (session_key, driver_number) REFERENCES session_drivers ON DELETE CASCADE
);

-- No natural key: messages can share a timestamp. event_id uses normalised text (spec §6.2).
CREATE TABLE race_control_messages (
    event_id      uuid        PRIMARY KEY,
    session_key   integer     NOT NULL REFERENCES sessions (session_key) ON DELETE CASCADE,
    date          timestamptz NOT NULL,
    lap_number    smallint,
    category      text,
    flag          text,
    scope         text,
    sector        smallint,
    driver_number smallint,
    message       text        NOT NULL
);
CREATE INDEX race_control_session_date ON race_control_messages (session_key, date);

CREATE TABLE weather (
    session_key       integer     NOT NULL REFERENCES sessions (session_key) ON DELETE CASCADE,
    date              timestamptz NOT NULL,
    air_temperature   double precision,
    track_temperature double precision,
    humidity          double precision,
    pressure          double precision,
    rainfall          smallint,
    wind_direction    smallint,
    wind_speed        double precision,
    PRIMARY KEY (session_key, date)
);

-- ---------------------------------------------------------------- derived data

-- SC / VSC / red-flag intervals derived from race control (spec §9.2); end_date null = open.
CREATE TABLE race_periods (
    session_key integer     NOT NULL REFERENCES sessions (session_key) ON DELETE CASCADE,
    period_type text        NOT NULL CHECK (period_type IN ('SC', 'VSC', 'RED')),
    start_date  timestamptz NOT NULL,
    end_date    timestamptz,
    start_lap   smallint,
    end_lap     smallint,
    PRIMARY KEY (session_key, period_type, start_date)
);

CREATE TABLE anomaly_runs (
    detection_run_id uuid        PRIMARY KEY,
    session_key      integer     NOT NULL REFERENCES sessions (session_key) ON DELETE CASCADE,
    method_version   text        NOT NULL,
    status           text        NOT NULL CHECK (status IN ('RUNNING', 'COMPLETED', 'FAILED')),
    started_at       timestamptz NOT NULL DEFAULT now(),
    finished_at      timestamptz,
    error            text
);

CREATE TABLE anomalies (
    anomaly_id       uuid        PRIMARY KEY,
    detection_run_id uuid        NOT NULL REFERENCES anomaly_runs (detection_run_id) ON DELETE CASCADE,
    session_key      integer     NOT NULL,
    driver_number    smallint    NOT NULL,
    lap_number       smallint,
    start_date       timestamptz,
    end_date         timestamptz,
    start_distance_m double precision,
    end_distance_m   double precision,
    anomaly_type     text        NOT NULL,
    observed_value   double precision,
    baseline_value   double precision,
    robust_z         double precision,
    severity         text        NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
    method           text        NOT NULL,
    method_version   text        NOT NULL,
    context          jsonb       NOT NULL DEFAULT '{}'::jsonb,
    explanation      text        NOT NULL,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX anomalies_session_driver ON anomalies (session_key, driver_number);

-- ---------------------------------------------------------------- producer control plane (spec §7.3)

CREATE TABLE producer_commands (
    id          bigserial   PRIMARY KEY,
    command     text        NOT NULL CHECK (command IN ('start', 'pause', 'resume', 'stop')),
    args        jsonb       NOT NULL DEFAULT '{}'::jsonb,
    status      text        NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'done', 'failed')),
    result      jsonb,
    error       text,
    created_at  timestamptz NOT NULL DEFAULT now(),
    claimed_at  timestamptz,
    finished_at timestamptz
);
CREATE INDEX producer_commands_pending ON producer_commands (created_at) WHERE status = 'pending';

CREATE TABLE producer_status (
    producer_id      text        PRIMARY KEY,
    mode             text,
    state            text,
    active_replay_id uuid,
    last_heartbeat   timestamptz NOT NULL,
    version          text
);

-- No foreign key to sessions: a run starts before its session data has been persisted.
CREATE TABLE producer_runs (
    replay_id        uuid        PRIMARY KEY,
    session_key      integer     NOT NULL,
    status           text        NOT NULL CHECK (status IN (
                         'STARTING', 'RUNNING', 'PAUSED', 'STOPPING', 'STOPPED',
                         'COMPLETED', 'FAILED', 'INTERRUPTED')),
    mode             text        NOT NULL CHECK (mode IN ('paced', 'backfill')),
    requested_speed  real,
    effective_speed  real,
    drivers          smallint[],
    events_published bigint      NOT NULL DEFAULT 0,
    error            text,
    created_at       timestamptz NOT NULL DEFAULT now(),
    started_at       timestamptz,
    finished_at      timestamptz,
    updated_at       timestamptz NOT NULL DEFAULT now()
);
-- Only one active replay at a time, wherever the producer runs (Render or a laptop).
CREATE UNIQUE INDEX one_active_run ON producer_runs ((true))
    WHERE status IN ('STARTING', 'RUNNING', 'PAUSED', 'STOPPING');

CREATE TABLE replay_checkpoints (
    replay_id         uuid        PRIMARY KEY REFERENCES producer_runs (replay_id) ON DELETE CASCADE,
    phase             text        NOT NULL,
    window_end        timestamptz,
    windows_completed integer     NOT NULL DEFAULT 0,
    events_published  bigint      NOT NULL DEFAULT 0,
    updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- consumer progress (spec §6.4, §7.4)

-- One row per replay and partition; updated inside the consumer's batch transaction.
CREATE TABLE replay_progress (
    replay_id               uuid        NOT NULL,
    topic                   text        NOT NULL,
    kafka_partition         integer     NOT NULL,
    latest_source_timestamp timestamptz,
    processed               bigint      NOT NULL DEFAULT 0,
    inserted                bigint      NOT NULL DEFAULT 0,
    duplicates              bigint      NOT NULL DEFAULT 0,
    placeholders            bigint      NOT NULL DEFAULT 0,
    updated_at              timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (replay_id, topic, kafka_partition)
);

CREATE TABLE consumer_status (
    consumer_id      text        PRIMARY KEY,
    last_poll        timestamptz,
    last_commit      timestamptz,
    broker_connected boolean,
    processed_total  bigint      NOT NULL DEFAULT 0,
    failed_total     bigint      NOT NULL DEFAULT 0,
    partition_lag    jsonb       NOT NULL DEFAULT '{}'::jsonb,
    updated_at       timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- AI assistant (spec §11.8)

CREATE TABLE ai_usage (
    day           date    NOT NULL,
    model         text    NOT NULL,
    requests      integer NOT NULL DEFAULT 0,
    input_tokens  bigint  NOT NULL DEFAULT 0,
    output_tokens bigint  NOT NULL DEFAULT 0,
    PRIMARY KEY (day, model)
);

-- Also the answer cache: same normalised question, session and drivers within 7 days.
CREATE TABLE ai_query_log (
    id                  bigserial   PRIMARY KEY,
    created_at          timestamptz NOT NULL DEFAULT now(),
    session_key         integer,
    drivers             smallint[],
    question            text        NOT NULL,
    question_normalized text        NOT NULL,
    intent              text,
    tool_calls          jsonb       NOT NULL DEFAULT '[]'::jsonb,
    answer_markdown     text,
    grounding           jsonb,
    model               text,
    fallback_used       boolean     NOT NULL DEFAULT false,
    input_tokens        integer,
    output_tokens       integer,
    latency_ms          integer,
    ip_hash             text
);
CREATE INDEX ai_query_log_cache ON ai_query_log (session_key, question_normalized, created_at DESC);
