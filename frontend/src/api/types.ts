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
  duration_sector_1: number | null;
  duration_sector_2: number | null;
  duration_sector_3: number | null;
  i1_speed: number | null;
  i2_speed: number | null;
  st_speed: number | null;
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
  | "tyre_strategy" | "teammates" | "sectors" | "speed_trace"
  | "kpis" | "pace" | "strongest_anomalies" | "data_trust" | "driver_summary" | "lap_times" | "driver_laps"
  | "driver_stints" | "lap_analysis" | "comparison" | "comparison_delta" | "comparison_traces"
  | "comparison_segments" | "comparison_corners" | "anomaly_list" | "anomaly_detail" | "replay_status"
  | "telemetry";

/** An earlier question and its answer, sent so a follow-up can refer back to it. */
export interface HistoryTurn {
  question: string;
  answer: string;
  /** The live cutoff the turn was answered at; omitted for a full-race answer (dropped in live mode). */
  cutoff_lap?: number;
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
  /** Live mode: the assistant knows the race only up to the end of this lap; omitted for the full race. */
  cutoff_lap?: number;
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

// ------------------------------------------------------------------ Remaining pages (phase 8)
// Mirrors backend/app/schemas/analytics.py, anomalies.py and producer.py.

export interface ClassifiedLap extends Lap {
  clean: boolean;
  reasons: string[]; // lap_1, pit_out_lap, in_lap, race_period:SC|VSC|RED, no_lap_time, telemetry_incomplete
  flags: string[]; // slower_than_107pct
  valid_samples: number | null;
  max_gap_s: number | null;
}

export interface StintPace {
  stint_number: number | null;
  compound: string | null;
  lap_start: number | null;
  lap_end: number | null;
  clean_laps: number;
  median_clean_s: number | null;
  degradation_s_per_lap: number | null;
}

export interface PaceRow {
  driver_number: number;
  acronym: string | null;
  team_colour: string | null;
  laps: number;
  clean_laps: number;
  excluded_laps: number;
  excluded: Record<string, number>; // reason -> laps
  best_clean_s: number | null;
  best_clean_lap: number | null;
  median_clean_s: number | null;
  std_s: number | null;
  mad_s: number | null;
  rank: number | null;
  behind_best_median_s: number | null;
  stints: StintPace[];
}

export interface Pace {
  session_key: number;
  total_laps: number;
  clean_laps: number;
  ranked: number;
  drivers: PaceRow[];
  provenance: Record<string, string>;
}

export interface Conditions {
  compound: string | null;
  tyre_age_laps: number | null;
  track_temperature_c: number | null;
}

export interface ZoneMetrics {
  onset_m: number | null;
  braking_distance_m: number | null;
  braking_duration_s: number | null;
  min_speed_kmh: number | null;
  min_speed_m: number | null;
  throttle_pickup_m: number | null;
  min_gear: number | null;
  avg_speed_kmh: number | null;
  max_speed_kmh: number | null;
}

export interface LapZone extends ZoneMetrics {
  number: number;
  label: string; // "Turn N" where verified circuit data matches, otherwise "Zone N"
  start_m: number;
  min_m: number;
}

export interface Consistency {
  laps: number;
  std_s: number | null;
  mad_s: number | null;
}

export interface StintSummary {
  stint_number: number | null;
  compound: string | null;
  clean_laps: number[];
  consistency: Consistency;
  degradation_s_per_lap: number | null;
  note: string;
}

export interface LapDetail {
  driver_number: number;
  acronym: string | null;
  lap_number: number;
  lap_duration: number | null;
  sectors: (number | null)[];
  speed_traps: Record<string, number | null>;
  clean: boolean | null;
  reasons: string[];
  flags: string[];
  conditions: Conditions;
}

export interface LapTrace {
  distance_m: (number | null)[];
  speed: (number | null)[];
  throttle: (number | null)[];
  brake: (number | null)[];
  gear: (number | null)[];
}

export interface LapAnalysis {
  lap: LapDetail;
  zones: LapZone[];
  full_throttle_share: number | null;
  braking_events: number;
  max_speed_kmh: number | null;
  max_rpm: number | null;
  gear_usage: Record<string, number>;
  rpm_by_gear: Record<string, number>;
  stint: StintSummary | null;
  trace: LapTrace;
  resolution_m: number;
  limitations: string[];
}

export type ComparisonMode = "fastest_clean" | "same_lap" | "median_clean";

export interface ComparedLap {
  driver_number: number;
  acronym: string | null;
  lap_number: number;
  lap_duration: number | null;
  clean: boolean | null;
  reasons: string[];
  conditions: Conditions;
}

export interface ComparedLaps {
  a: ComparedLap;
  b: ComparedLap;
  selection: string;
  reference: string;
}

export interface Segment {
  kind: string;
  label: string;
  start_m: number;
  end_m: number;
  time_delta_s: number; // positive: driver A lost time in this segment
}

export interface ZoneDeltas {
  onset_m: number | null; // positive: A brakes later
  braking_duration_s: number | null;
  min_speed_kmh: number | null;
  throttle_pickup_m: number | null;
}

export interface ComparedZone {
  number: number;
  label: string;
  start_m: number;
  min_m: number;
  a: ZoneMetrics;
  b: ZoneMetrics;
  deltas: ZoneDeltas;
}

export interface ComparisonTrace {
  distance_m: (number | null)[];
  delta_s: (number | null)[];
  speed_a: (number | null)[];
  speed_b: (number | null)[];
  throttle_a: (number | null)[];
  throttle_b: (number | null)[];
  brake_a: (number | null)[];
  brake_b: (number | null)[];
}

export interface Comparison {
  laps: ComparedLaps;
  lap_delta_s: number | null;
  sector_deltas_s: (number | null)[];
  speed_trap_deltas_kmh: Record<string, number | null>;
  segments: Segment[];
  biggest_losses: Segment[];
  biggest_gains: Segment[];
  zones: ComparedZone[];
  full_throttle_share: Record<string, number | null>;
  trace: ComparisonTrace;
  resolution_m: number;
  limitations: string[];
}

export type Severity = "low" | "medium" | "high";

export interface DetectionRun {
  detection_run_id: string;
  status: string; // RUNNING, COMPLETED or FAILED
  method_version: string;
  started_at: string;
  finished_at: string | null;
  error: string | null;
  summary: {
    by_severity?: Record<Severity, number>;
    by_type?: Record<string, number>;
    laps_analysed?: number;
    drivers_analysed?: number;
    anomalies?: number;
  };
}

export interface AnomalyContext {
  segment?: { distance_m: (number | null)[]; observed_kmh: (number | null)[]; baseline_kmh: (number | null)[] };
  race_situation?: string;
  where?: string[];
  threshold?: string;
  conditions?: Conditions;
  flags?: string[];
}

export interface Anomaly {
  anomaly_id: string;
  detection_run_id: string;
  driver_number: number;
  acronym: string | null;
  lap_number: number | null;
  start_date: string | null;
  end_date: string | null;
  start_distance_m: number | null;
  end_distance_m: number | null;
  anomaly_type: string;
  observed_value: number | null;
  baseline_value: number | null;
  robust_z: number | null;
  severity: Severity;
  method: string;
  method_version: string;
  context: AnomalyContext;
  explanation: string;
}

export interface AnomalyList {
  session_key: number;
  method_version: string;
  latest_run: DetectionRun | null; // the most recent run in any state
  last_completed_run: DetectionRun | null; // the run whose results are listed
  total: number;
  limit: number;
  offset: number;
  items: Anomaly[]; // without context.segment; the single-anomaly endpoint has it
}

/** The in-page logo the admin picked for every visitor: the chrome car seen from the side or from the front. */
export type LogoChoice = "side" | "front";

/** The browser-tab icon the admin picked: the orange square, or the chrome side or front car (transparent). */
export type FaviconChoice = "orange" | "side" | "front";

/** GET /api/settings (public); POST /api/admin/settings (admin) takes either or both and answers with both. */
export interface SiteSettings {
  logo: LogoChoice;
  favicon: FaviconChoice;
}

export interface AccessToken {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export type CommandName = "start" | "pause" | "resume" | "stop";

export interface CommandQueued {
  command_id: number;
  command: string;
  status: string;
}

export interface ProducerCommand {
  command_id: number;
  command: string;
  args: Record<string, unknown>;
  status: "pending" | "accepted" | "rejected" | "expired" | "done" | "failed";
  result: Record<string, unknown> | null;
  error: string | null;
  created_at: string;
  finished_at: string | null;
}
