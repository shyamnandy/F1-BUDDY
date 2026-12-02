// Mirrors backend/app/schemas/api.py, backend/app/schemas/ai.py and the /health response (spec §12).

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

export interface PeriodSpan {
  period_type: string; // SC, VSC or RED
  start_lap: number | null;
  end_lap: number | null;
}

export interface SessionDetail extends SessionSummary {
  laps: number | null;
  drivers: number;
  race_periods: number;
  periods: PeriodSpan[];
  telemetry_samples: number;
  telemetry_from: string | null;
  telemetry_to: string | null;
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

export interface RaceControlNote {
  date: string;
  lap: number | null;
  category: string | null;
  flag: string | null;
  message: string;
}

export interface TrackStatus {
  status: "GREEN" | "SC" | "VSC" | "RED" | "CHEQUERED";
  message: RaceControlNote | null; // the latest race-control message, blue flags skipped
}

export interface WeatherNow {
  date: string;
  air_temperature_c: number | null;
  track_temperature_c: number | null;
  humidity_pct: number | null;
  rainfall: boolean | null;
  wind_speed_ms: number | null;
  wind_direction_deg: number | null;
}

export interface OrderEntry {
  position: number;
  driver_number: number;
  acronym: string | null;
  team_name: string | null;
  team_colour: string | null;
  laps_completed: number;
  behind_leader_s: number | null;
  laps_behind: number | null;
  behind_car_ahead_s: number | null;
  compound: string | null;
  tyre_age_laps: number | null;
  stops: number;
  retired: boolean;
}

export interface FastestLap {
  driver_number: number;
  acronym: string | null;
  lap: number;
  time_s: number;
}

/** The race at a moment: a lap, or a replay-clock time resolved to the leader's lap. */
export interface RaceState {
  session_key: number;
  lap: number;
  total_laps: number;
  moment: string | null;
  race_time_s: number | null;
  track_status: TrackStatus;
  weather: WeatherNow | null;
  order: OrderEntry[];
  fastest_lap: FastestLap | null;
  provenance: Record<string, string>;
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
    status: RunStatus;
    mode: string;
    effective_speed: number | null;
    events_published: number;
    error: string | null;
  } | null;
  checkpoint: { phase: string; window_end: string | null; windows_completed: number } | null;
  progress: { processed: number; inserted: number; duplicates: number; placeholders: number } | null;
  replay_clock: string | null;
}

export type RunStatus =
  | "STARTING" | "RUNNING" | "PAUSED" | "STOPPING" | "STOPPED" | "COMPLETED" | "FAILED" | "INTERRUPTED";

// ------------------------------------------------------------------ AI assistant (spec §11.6)

export type Persona = "fan" | "engineer";
export type Page = "overview" | "driver" | "compare" | "anomalies" | "replay" | "assistant";

export type CardId =
  | "takeaways" | "result" | "race_story" | "running_order" | "positions" | "gaps" | "highlights"
  | "tyre_strategy" | "teammates" | "sectors" | "speed_trace";

/** An earlier question and its answer, sent so a follow-up can refer back to it. */
export interface HistoryTurn {
  question: string;
  answer: string;
}

export type StepName = "context" | "model" | "tools" | "grounding" | "regenerate" | "switch" | "wait";

export interface TimelineStep {
  step: StepName;
  at_ms: number;
  ms: number;
  detail: Record<string, unknown>;
}

export interface AnswerTrace {
  timeline: TimelineStep[];
  context: string | null;
  follow_ups: number;
  card: CardId | null;
  run_ms: number | null;
}

/** One step of the pipeline, as the stream reports it while the answer is being made. */
export interface ProgressEvent {
  step: StepName;
  call?: number;
  model?: string;
  after_tools?: boolean;
  tools?: string[];
  unverified?: string[];
  from?: string;
  to?: string;
  reason?: string;
  seconds?: number;
}

export interface AiQuery {
  session_key: number;
  question: string;
  drivers?: number[];
  laps?: number[];
  persona?: Persona;
  page?: Page | null;
  at_lap?: number | null;
  history?: HistoryTurn[];
  card?: CardId;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  duration_ms: number;
  is_error: boolean;
}

export interface ToolCallBrief {
  name: string;
  arguments: Record<string, unknown>;
  duration_ms: number;
  is_error: boolean;
  data_used: Record<string, number>;
  error: string | null;
}

export interface Grounding {
  verified: boolean;
  unverified_numbers: string[];
  checked?: number | null;
}

export interface AiAnswer {
  answer_markdown: string | null;
  message: string | null; // shown instead of an answer when the model gave none
  intent: string;
  tool_calls: ToolCall[];
  evidence: Record<string, unknown>[];
  limitations: string[];
  grounding: Grounding;
  usage: Record<string, number>;
  model: string | null;
  fallback_used: boolean;
  cached: boolean;
  cached_at: string | null;
  persona: Persona; // the persona the question was asked as
  latency_ms: number;
  trace: AnswerTrace | null;
}

export interface SavedAnswer {
  answer_markdown: string;
  answered_at: string;
  model: string | null;
  limitations: string[];
  tool_calls: ToolCallBrief[];
  grounding: Grounding;
  usage: Record<string, number>;
  fallback_used: boolean;
  trace: AnswerTrace | null;
}

export interface ExampleItem {
  segment: string;
  question: string;
  saved: SavedAnswer | null;
}

export interface AiExamples {
  session_key: number;
  persona: Persona;
  items: ExampleItem[];
}

// ------------------------------------------------------------------ Fan Overview (phase 8 slice 2A)

export interface ProgressPoint {
  lap: number;
  position: number | null;
  behind_leader_s: number | null;
  laps_behind: number | null;
}

export interface StintBar {
  compound: string | null;
  lap_start: number;
  lap_end: number | null;
  tyre_age_at_start: number | null; // 0 = new
}

export interface ProgressDriver {
  driver_number: number;
  acronym: string | null;
  team_name: string | null;
  team_colour: string | null;
  final_position: number | null; // official; null without a result or for unclassified cars
  status: string | null; // Finished, DNF, DNS or DSQ; null without a result
  last_lap: number;
  points: ProgressPoint[];
  stints: StintBar[];
}

export interface RaceProgress {
  session_key: number;
  total_laps: number;
  drivers: ProgressDriver[];
  provenance: Record<string, string>;
}

export interface SectorDriver {
  driver_number: number;
  acronym: string | null;
  team_colour: string | null;
  laps_used: number;
  best: (number | null)[]; // sectors 1-3, seconds
  median: (number | null)[];
  top_speed_kmh: number | null;
}

export interface SectorBest {
  sector: number;
  time_s: number;
  driver_number: number;
  acronym: string | null;
}

export interface Sectors {
  session_key: number;
  field_best: SectorBest[];
  drivers: SectorDriver[];
  provenance: Record<string, string>;
}

export type StoryKind =
  | "start" | "safety_car" | "vsc" | "red_flag" | "retirement" | "penalty" | "fastest_lap" | "finish";
export type Provenance = "official" | "derived";

export interface StoryMoment {
  lap: number;
  kind: StoryKind;
  title: string;
  detail: string;
  drivers: number[];
  provenance: Provenance;
}

export interface RaceStory {
  session_key: number;
  moments: StoryMoment[];
}

export interface Evidence {
  kind: "result" | "lap" | "driver" | "anomaly";
  lap: number | null;
  drivers: number[];
  anomaly_id: string | null;
}

export interface Takeaway {
  id: string;
  text: string;
  evidence: Evidence;
  provenance: Provenance;
}

export interface Takeaways {
  session_key: number;
  persona: Persona;
  items: Takeaway[];
}

export interface SessionResult {
  position: number | null;
  driver_number: number;
  acronym: string | null;
  full_name: string | null;
  team_name: string | null;
  team_colour: string | null;
  laps: number | null;
  points: number | null;
  duration_s: number | null;
  gap_to_leader_s: number | null;
  gap_to_leader: string | null;
  status: string; // Finished, DNF, DNS or DSQ
}
