// Shapes copied from the real API responses for session 11377 (backend/app/schemas/api.py and ai.py).
import type { AiAnswer, AiExamples, RaceState, SessionDetail } from "../src/api/types";

export const sessions = {
  items: [
    {
      session_key: 11377, session_name: "Race", session_type: "Race", year: 2026, location: "Baku",
      country_name: "Azerbaijan", circuit_short_name: "Baku", date_start: "2026-09-26T11:00:00Z",
      date_end: "2026-09-26T13:00:00Z",
    },
  ],
  total: 1, limit: 50, offset: 0,
};

export const drivers = [
  { driver_number: 3, name_acronym: "VER", full_name: "Max VERSTAPPEN", broadcast_name: "M VERSTAPPEN",
    team_name: "Red Bull Racing", team_colour: "4781D7", headshot_url: null },
  { driver_number: 63, name_acronym: "RUS", full_name: "George RUSSELL", broadcast_name: "G RUSSELL",
    team_name: "Mercedes", team_colour: "00D7B6", headshot_url: null },
];

export const laps = [27, 28, 29].map((n) => ({
  driver_number: 3, lap_number: n, date_start: `2026-09-26T11:${50 + n - 27}:00Z`, lap_duration: 107.37,
  duration_sector_1: 35.1, duration_sector_2: 45.2, duration_sector_3: 27.07, i1_speed: 300, i2_speed: 210,
  st_speed: 330, is_pit_out_lap: false,
}));

export const telemetry = {
  session_key: 11377, driver_number: 3, lap_number: 28, start: "2026-09-26T11:51:00Z", end: "2026-09-26T11:52:47Z",
  total_points: 3, downsampled: false, placeholder_samples: 0,
  points: [
    { date: "2026-09-26T11:51:00.100Z", speed: 312, rpm: 11500, throttle: 100, brake: 0, n_gear: 8, drs: null },
    { date: "2026-09-26T11:51:00.350Z", speed: 298, rpm: 11000, throttle: 0, brake: 100, n_gear: 7, drs: null },
    { date: "2026-09-26T11:51:00.600Z", speed: 241, rpm: 10200, throttle: 0, brake: 100, n_gear: 5, drs: null },
  ],
};

export const health = {
  status: "ok", db: "ok",
  consumer: { alive: true, last_poll_age_s: 2.1, broker_connected: true },
  producer: { alive: true, last_heartbeat_age_s: 4.0, state: "idle" },
};

export const replayStatus = {
  producer: { alive: true, age_s: 4.0, state: "idle", active_replay_id: null },
  consumer: { alive: true, age_s: 2.1, broker_connected: true, processed_total: 5909, failed_total: 0,
              lag: { "f1.telemetry.raw[0]": 0 } },
  run: { replay_id: "16f41ef0-bcc2-4568-a687-683214ad0042", session_key: 11377, status: "COMPLETED", mode: "backfill",
         requested_speed: 1, effective_speed: 1, drivers: [3, 63], range_start: null, range_end: null,
         events_published: 5909, error: null, created_at: "2026-11-29T18:30:25Z", started_at: "2026-11-29T18:30:25Z",
         finished_at: "2026-11-29T18:30:51Z" },
  checkpoint: { phase: "car_data", window_end: "2026-09-26T12:02:25.352Z", windows_completed: 2, events_published: 5909 },
  progress: { processed: 5909, inserted: 5906, duplicates: 3, placeholders: 4 },
  replay_clock: "2026-09-26T12:02:25.054Z",
};

// GET /api/sessions/11377: the two Safety Car spans are derived from race control on every read.
export const sessionDetail = {
  session_key: 11377, session_name: "Race", session_type: "Race", year: 2026, location: "Baku",
  country_name: "Azerbaijan", circuit_short_name: "Baku", date_start: "2026-09-26T11:00:00Z",
  date_end: "2026-09-26T13:00:00Z", laps: 51, drivers: 22, race_periods: 0,
  periods: [
    { period_type: "SC", start_lap: 31, end_lap: 35 },
    { period_type: "SC", start_lap: 36, end_lap: 38 },
  ],
  telemetry_samples: 533742, telemetry_from: "2026-09-26T11:00:00.200000Z",
  telemetry_to: "2026-09-26T12:48:38.585000Z",
} satisfies SessionDetail;

// GET /api/sessions/11377/state?lap=30, trimmed to the podium and one retired car (ALB, P20).
export const raceState30 = {
  session_key: 11377, lap: 30, total_laps: 51, moment: "2026-09-26T11:57:46.152000Z", race_time_s: 3235.441,
  track_status: {
    status: "GREEN",
    message: { date: "2026-09-26T11:57:46Z", lap: 31, category: "Flag", flag: "YELLOW",
               message: "YELLOW IN TRACK SECTOR 6" },
  },
  weather: {
    date: "2026-09-26T11:56:59.855000Z", air_temperature_c: 26.4, track_temperature_c: 42.8, humidity_pct: 56.1,
    rainfall: false, wind_speed_ms: 1.5, wind_direction_deg: 209,
  },
  order: [
    { position: 1, driver_number: 63, acronym: "RUS", team_name: "Mercedes", team_colour: "00D7B6", laps_completed: 30,
      behind_leader_s: 0.0, laps_behind: 0, behind_car_ahead_s: null, compound: "MEDIUM", tyre_age_laps: 32, stops: 0,
      retired: false },
    { position: 2, driver_number: 81, acronym: "PIA", team_name: "McLaren", team_colour: "F47600", laps_completed: 30,
      behind_leader_s: 11.548, laps_behind: 0, behind_car_ahead_s: 11.548, compound: "SOFT", tyre_age_laps: 30,
      stops: 0, retired: false },
    { position: 3, driver_number: 3, acronym: "VER", team_name: "Red Bull Racing", team_colour: "4781D7",
      laps_completed: 30, behind_leader_s: 12.625, laps_behind: 0, behind_car_ahead_s: 1.077, compound: "MEDIUM",
      tyre_age_laps: 30, stops: 0, retired: false },
    { position: 20, driver_number: 23, acronym: "ALB", team_name: "Williams", team_colour: "1868DB",
      laps_completed: 29, behind_leader_s: null, laps_behind: null, behind_car_ahead_s: null, compound: "SOFT",
      tyre_age_laps: 29, stops: 0, retired: true },
  ],
  fastest_lap: { driver_number: 63, acronym: "RUS", lap: 30, time_s: 106.937 },
  provenance: {
    order: "Derived from summed lap times; penalties appear in the final classification.",
    track_status: "Derived from race control messages.",
    weather: "Official (OpenF1 weather).",
  },
} satisfies RaceState;

// GET /api/ai/examples?session_key=11377&persona=fan, with the first answer saved ahead of time.
export const examplesFan = {
  session_key: 11377, persona: "fan",
  items: [
    { segment: "Result and podium", question: "Who won the race, and by how much?",
      saved: { answer_markdown: "**What happened:** George Russell won by 0.196 s.",
               answered_at: "2026-11-30T09:12:44Z", model: "gemini-3.5-flash-lite",
               limitations: ["Gaps are to the winner at the finish; lapped cars show laps down in gap_text."] } },
    { segment: "The race story", question: "What were the key moments of this race?", saved: null },
  ],
} satisfies AiExamples;

const RESULT_SOURCE = "official classification (OpenF1 session_result), penalties included";
const RESULT_LIMITATIONS = [
  "Gaps are to the winner at the finish; lapped cars show laps down in gap_text.",
  "Positions are the official classification, so any time penalties are already applied.",
];

// POST /api/ai/query: built from the AiAnswer model (no live call, so no quota spent).
export const aiAnswer = {
  answer_markdown: "**What happened:** George Russell won the race by 0.196 s.\n\n"
    + "- Max Verstappen finished second, 0.196 s behind.\n"
    + "- Isack Hadjar completed the podium, 10.704 s behind.",
  message: null,
  intent: "result",
  tool_calls: [{
    name: "get_race_result",
    arguments: {},
    result: {
      classification: [
        { position: 1, driver_number: 63, acronym: "RUS", team: "Mercedes", laps: 51, status: "Finished",
          behind_winner_s: 0.0, points: 25.0 },
        { position: 2, driver_number: 3, acronym: "VER", team: "Red Bull Racing", laps: 51, status: "Finished",
          behind_winner_s: 0.196, points: 18.0 },
        { position: 3, driver_number: 6, acronym: "HAD", team: "Red Bull Racing", laps: 51, status: "Finished",
          behind_winner_s: 10.704, points: 15.0 },
      ],
      evidence: { source: RESULT_SOURCE },
      limitations: RESULT_LIMITATIONS,
      data_used: { results: 22 },
    },
    duration_ms: 38,
    is_error: false,
  }],
  evidence: [{ tool: "get_race_result", source: RESULT_SOURCE }],
  limitations: RESULT_LIMITATIONS,
  grounding: { verified: true, unverified_numbers: [] },
  usage: { input_tokens: 2140, output_tokens: 96, model_calls: 2 },
  model: "gemini-3.5-flash-lite",
  fallback_used: false,
  cached: false,
  cached_at: null,
  persona: "fan",
} satisfies AiAnswer;
