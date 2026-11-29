// Mirrors backend/app/schemas/api.py and the /health response (spec §12).

export interface SessionSummary {
  session_key: number;
  session_name: string | null;
  session_type: string | null;
  year: number | null;
  location: string | null;
  country_name: string | null;
  circuit_short_name: string | null;
  date_start: string | null;
  date_end: string | null;
}

export interface SessionList {
  items: SessionSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface Driver {
  driver_number: number;
  name_acronym: string | null;
  full_name: string | null;
  broadcast_name: string | null;
  team_name: string | null;
  team_colour: string | null;
  headshot_url: string | null;
}

export interface Lap {
  driver_number: number;
  lap_number: number;
  date_start: string | null;
  lap_duration: number | null;
  is_pit_out_lap: boolean | null;
}

export interface TelemetryPoint {
  date: string;
  speed: number | null;
  rpm: number | null;
  throttle: number | null;
  brake: number | null;
  n_gear: number | null;
  drs: number | null;
}

export interface Telemetry {
  session_key: number;
  driver_number: number;
  lap_number: number | null;
  start: string;
  end: string;
  total_points: number;
  downsampled: boolean;
  placeholder_samples: number;
  points: TelemetryPoint[];
}

export interface Health {
  status: "ok" | "degraded";
  db: "ok";
  consumer: { alive: boolean; last_poll_age_s: number | null; broker_connected: boolean | null };
  producer: { alive: boolean; last_heartbeat_age_s: number | null; state: string | null };
}

export interface ReplayStatus {
  producer: { alive: boolean; age_s: number | null; state: string | null; active_replay_id: string | null };
  consumer: {
    alive: boolean;
    age_s: number | null;
    broker_connected: boolean | null;
    processed_total: number | null;
    failed_total: number | null;
    lag: Record<string, number>;
  };
  run: {
    replay_id: string;
    session_key: number;
    status: string;
    mode: string;
    effective_speed: number | null;
    events_published: number;
    error: string | null;
  } | null;
  checkpoint: { phase: string; window_end: string | null; windows_completed: number } | null;
  progress: { processed: number; inserted: number; duplicates: number; placeholders: number } | null;
  replay_clock: string | null;
}
