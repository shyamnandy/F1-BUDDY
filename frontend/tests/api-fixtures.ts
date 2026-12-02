// Shapes copied from the real API responses for session 11377 (backend/app/schemas/api.py and ai.py).
import type {
  AiAnswer, AiExamples, Anomaly, AnomalyList, AnswerTrace, ClassifiedLap, Comparison, LapAnalysis, Pace, RaceProgress, ReplayStatus, RaceState, RaceStory, Sectors, SessionDetail, SessionResult, Takeaways,
} from "../src/api/types";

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

// The pipeline timeline of a two-call answer (the trace the stream's final answer carries).
export const answerTrace = {
  timeline: [
    { step: "context", at_ms: 0, ms: 180, detail: {} },
    { step: "model", at_ms: 181, ms: 2100,
      detail: { call: 1, model: "gemini-3.8-flash", after_tools: false, outcome: "tools", input_tokens: 700,
                output_tokens: 20 } },
    { step: "tools", at_ms: 2282, ms: 340, detail: { tools: ["get_race_result"], errors: 0 } },
    { step: "model", at_ms: 2623, ms: 3100,
      detail: { call: 2, model: "gemini-3.8-flash", after_tools: true, outcome: "answer", input_tokens: 1200,
                output_tokens: 80 } },
    { step: "grounding", at_ms: 5724, ms: 2, detail: { checked: 1, unverified: [] } },
  ],
  context: "Session: 2026 Baku Race, lap 30.",
  follow_ups: 0,
  card: null,
  run_ms: null,
} satisfies AnswerTrace;

// GET /api/ai/examples?session_key=11377&persona=fan, with the first answer saved ahead of time.
export const examplesFan = {
  session_key: 11377, persona: "fan",
  items: [
    { segment: "Result and podium", question: "Who won the race, and by how much?",
      saved: { answer_markdown: "**What happened:** George Russell won by 0.196 s.",
               answered_at: "2026-11-30T09:12:44Z", model: "gemini-3.5-flash-lite",
               limitations: ["Gaps are to the winner at the finish; lapped cars show laps down in gap_text."],
               tool_calls: [{ name: "get_race_result", arguments: {}, duration_ms: 38, is_error: false,
                              data_used: { results: 22 }, error: null }],
               grounding: { verified: true, unverified_numbers: [], checked: 4 },
               usage: { input_tokens: 2140, output_tokens: 96 }, fallback_used: false,
               trace: answerTrace } },
    { segment: "The race story", question: "What were the key moments of this race?", saved: null },
  ],
} satisfies AiExamples;

const RESULT_SOURCE = "official classification (OpenF1 session_result), penalties included";
const RESULT_LIMITATIONS = [
  "Gaps are to the winner at the finish; lapped cars show laps down in gap_text.",
  "Positions are the official classification, so any time penalties are already applied.",
];

// POST /api/ai/query/stream (its final "answer" frame): built from the AiAnswer model (no live call, so no quota spent).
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
  grounding: { verified: true, unverified_numbers: [], checked: 4 },
  usage: { input_tokens: 2140, output_tokens: 96, model_calls: 2 },
  model: "gemini-3.5-flash-lite",
  fallback_used: false,
  cached: false,
  cached_at: null,
  persona: "fan",
  latency_ms: 5726,
  trace: answerTrace,
} satisfies AiAnswer;

// ---- Phase 8 slice 2A: real responses for session 11377, trimmed (progress and sectors to a few cars).
export const raceProgress = {
  "session_key": 11377,
  "total_laps": 51,
  "drivers": [
    {
      "driver_number": 63,
      "acronym": "RUS",
      "team_name": "Mercedes",
      "team_colour": "00D7B6",
      "final_position": 1,
      "status": "Finished",
      "last_lap": 51,
      "points": [
        {
          "lap": 1,
          "position": 1,
          "behind_leader_s": 0.0,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 1,
          "behind_leader_s": 0.0,
          "laps_behind": 0
        },
        {
          "lap": 30,
          "position": 1,
          "behind_leader_s": 0.0,
          "laps_behind": 0
        },
        {
          "lap": 31,
          "position": 1,
          "behind_leader_s": 0.0,
          "laps_behind": 0
        },
        {
          "lap": 51,
          "position": 1,
          "behind_leader_s": 0.0,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "MEDIUM",
          "lap_start": 1,
          "lap_end": 31,
          "tyre_age_at_start": 2
        },
        {
          "compound": "SOFT",
          "lap_start": 32,
          "lap_end": 51,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 3,
      "acronym": "VER",
      "team_name": "Red Bull Racing",
      "team_colour": "4781D7",
      "final_position": 2,
      "status": "Finished",
      "last_lap": 51,
      "points": [
        {
          "lap": 1,
          "position": 7,
          "behind_leader_s": 4.326,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 6,
          "behind_leader_s": 4.027,
          "laps_behind": 0
        },
        {
          "lap": 30,
          "position": 3,
          "behind_leader_s": 12.625,
          "laps_behind": 0
        },
        {
          "lap": 31,
          "position": 3,
          "behind_leader_s": 16.63,
          "laps_behind": 0
        },
        {
          "lap": 51,
          "position": 2,
          "behind_leader_s": 0.316,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "MEDIUM",
          "lap_start": 1,
          "lap_end": 31,
          "tyre_age_at_start": 0
        },
        {
          "compound": "SOFT",
          "lap_start": 32,
          "lap_end": 51,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 6,
      "acronym": "HAD",
      "team_name": "Red Bull Racing",
      "team_colour": "4781D7",
      "final_position": 3,
      "status": "Finished",
      "last_lap": 51,
      "points": [
        {
          "lap": 1,
          "position": 5,
          "behind_leader_s": 2.79,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 4,
          "behind_leader_s": 3.231,
          "laps_behind": 0
        },
        {
          "lap": 30,
          "position": 4,
          "behind_leader_s": 13.257,
          "laps_behind": 0
        },
        {
          "lap": 31,
          "position": 4,
          "behind_leader_s": 22.503,
          "laps_behind": 0
        },
        {
          "lap": 51,
          "position": 3,
          "behind_leader_s": 10.798,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "SOFT",
          "lap_start": 1,
          "lap_end": 31,
          "tyre_age_at_start": 0
        },
        {
          "compound": "MEDIUM",
          "lap_start": 32,
          "lap_end": 51,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 16,
      "acronym": "LEC",
      "team_name": "Ferrari",
      "team_colour": "ED1131",
      "final_position": 4,
      "status": "Finished",
      "last_lap": 51,
      "points": [
        {
          "lap": 1,
          "position": 3,
          "behind_leader_s": 1.88,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 3,
          "behind_leader_s": 2.728,
          "laps_behind": 0
        },
        {
          "lap": 30,
          "position": 5,
          "behind_leader_s": 18.334,
          "laps_behind": 0
        },
        {
          "lap": 31,
          "position": 5,
          "behind_leader_s": 25.026,
          "laps_behind": 0
        },
        {
          "lap": 51,
          "position": 4,
          "behind_leader_s": 14.253,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "SOFT",
          "lap_start": 1,
          "lap_end": 31,
          "tyre_age_at_start": 0
        },
        {
          "compound": "MEDIUM",
          "lap_start": 32,
          "lap_end": 51,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 12,
      "acronym": "ANT",
      "team_name": "Mercedes",
      "team_colour": "00D7B6",
      "final_position": 5,
      "status": "Finished",
      "last_lap": 51,
      "points": [
        {
          "lap": 1,
          "position": 17,
          "behind_leader_s": 11.328,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 17,
          "behind_leader_s": 13.43,
          "laps_behind": 0
        },
        {
          "lap": 30,
          "position": 8,
          "behind_leader_s": 50.322,
          "laps_behind": 0
        },
        {
          "lap": 31,
          "position": 8,
          "behind_leader_s": 65.477,
          "laps_behind": 0
        },
        {
          "lap": 51,
          "position": 5,
          "behind_leader_s": 14.613,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "MEDIUM",
          "lap_start": 1,
          "lap_end": 30,
          "tyre_age_at_start": 2
        },
        {
          "compound": "SOFT",
          "lap_start": 31,
          "lap_end": 51,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 81,
      "acronym": "PIA",
      "team_name": "McLaren",
      "team_colour": "F47600",
      "final_position": 13,
      "status": "Finished",
      "last_lap": 51,
      "points": [
        {
          "lap": 1,
          "position": 2,
          "behind_leader_s": 1.365,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 2,
          "behind_leader_s": 1.637,
          "laps_behind": 0
        },
        {
          "lap": 30,
          "position": 2,
          "behind_leader_s": 11.548,
          "laps_behind": 0
        },
        {
          "lap": 31,
          "position": 2,
          "behind_leader_s": 15.953,
          "laps_behind": 0
        },
        {
          "lap": 51,
          "position": 14,
          "behind_leader_s": 36.486,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "SOFT",
          "lap_start": 1,
          "lap_end": 31,
          "tyre_age_at_start": 0
        },
        {
          "compound": "MEDIUM",
          "lap_start": 32,
          "lap_end": 51,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 23,
      "acronym": "ALB",
      "team_name": "Williams",
      "team_colour": "1868DB",
      "final_position": null,
      "status": "DNF",
      "last_lap": 29,
      "points": [
        {
          "lap": 1,
          "position": 11,
          "behind_leader_s": 7.617,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 12,
          "behind_leader_s": 9.883,
          "laps_behind": 0
        },
        {
          "lap": 29,
          "position": 13,
          "behind_leader_s": 55.785,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "SOFT",
          "lap_start": 1,
          "lap_end": 29,
          "tyre_age_at_start": 0
        }
      ]
    },
    {
      "driver_number": 18,
      "acronym": "STR",
      "team_name": "Aston Martin",
      "team_colour": "229971",
      "final_position": null,
      "status": "DNF",
      "last_lap": 7,
      "points": [
        {
          "lap": 1,
          "position": 22,
          "behind_leader_s": 16.047,
          "laps_behind": 0
        },
        {
          "lap": 2,
          "position": 22,
          "behind_leader_s": 18.665,
          "laps_behind": 0
        },
        {
          "lap": 3,
          "position": 22,
          "behind_leader_s": 21.889,
          "laps_behind": 0
        },
        {
          "lap": 4,
          "position": 22,
          "behind_leader_s": 25.628,
          "laps_behind": 0
        },
        {
          "lap": 5,
          "position": 22,
          "behind_leader_s": 29.811,
          "laps_behind": 0
        },
        {
          "lap": 6,
          "position": 22,
          "behind_leader_s": 33.753,
          "laps_behind": 0
        },
        {
          "lap": 7,
          "position": 22,
          "behind_leader_s": 37.664,
          "laps_behind": 0
        }
      ],
      "stints": [
        {
          "compound": "SOFT",
          "lap_start": 1,
          "lap_end": 7,
          "tyre_age_at_start": 0
        }
      ]
    }
  ],
  "provenance": {
    "positions": "Derived from summed lap times; penalties appear in the final classification.",
    "stints": "OpenF1 stints; a pit-lane pass without new tyres is merged."
  }
} as RaceProgress;

export const sectors = {
  "session_key": 11377,
  "field_best": [
    {
      "sector": 1,
      "time_s": 37.056,
      "driver_number": 63,
      "acronym": "RUS"
    },
    {
      "sector": 2,
      "time_s": 42.615,
      "driver_number": 63,
      "acronym": "RUS"
    },
    {
      "sector": 3,
      "time_s": 24.346,
      "driver_number": 30,
      "acronym": "LAW"
    }
  ],
  "drivers": [
    {
      "driver_number": 63,
      "acronym": "RUS",
      "team_colour": "00D7B6",
      "laps_used": 42,
      "best": [
        37.056,
        42.615,
        25.159
      ],
      "median": [
        38.174,
        43.782,
        25.379
      ],
      "top_speed_kmh": 327
    },
    {
      "driver_number": 3,
      "acronym": "VER",
      "team_colour": "4781D7",
      "laps_used": 42,
      "best": [
        37.122,
        42.851,
        24.662
      ],
      "median": [
        38.413,
        44.151,
        25.065
      ],
      "top_speed_kmh": 344
    },
    {
      "driver_number": 6,
      "acronym": "HAD",
      "team_colour": "4781D7",
      "laps_used": 42,
      "best": [
        37.426,
        43.085,
        24.719
      ],
      "median": [
        38.401,
        44.311,
        25.047
      ],
      "top_speed_kmh": 342
    },
    {
      "driver_number": 30,
      "acronym": "LAW",
      "team_colour": "6C98FF",
      "laps_used": 42,
      "best": [
        38.197,
        44.074,
        24.346
      ],
      "median": [
        38.924,
        44.602,
        25.382
      ],
      "top_speed_kmh": 349
    }
  ],
  "provenance": {
    "sectors": "Official sector times; lap 1, pit in/out laps and Safety Car, VSC and red-flag laps are left out.",
    "top_speed": "Highest speed-trap reading (official)."
  }
} as Sectors;

export const story = {
  "session_key": 11377,
  "moments": [
    {
      "lap": 1,
      "kind": "start",
      "title": "Race start",
      "detail": "RUS leads after lap 1",
      "drivers": [
        63
      ],
      "provenance": "derived"
    },
    {
      "lap": 8,
      "kind": "retirement",
      "title": "STR retires",
      "detail": "After 7 laps",
      "drivers": [
        18
      ],
      "provenance": "official"
    },
    {
      "lap": 21,
      "kind": "retirement",
      "title": "ALO retires",
      "detail": "After 20 laps",
      "drivers": [
        14
      ],
      "provenance": "official"
    },
    {
      "lap": 30,
      "kind": "retirement",
      "title": "ALB retires",
      "detail": "After 29 laps",
      "drivers": [
        23
      ],
      "provenance": "official"
    },
    {
      "lap": 31,
      "kind": "safety_car",
      "title": "Safety Car",
      "detail": "Laps 31\u201335",
      "drivers": [],
      "provenance": "official"
    },
    {
      "lap": 36,
      "kind": "safety_car",
      "title": "Safety Car",
      "detail": "Laps 36\u201338",
      "drivers": [],
      "provenance": "official"
    },
    {
      "lap": 36,
      "kind": "retirement",
      "title": "NOR retires",
      "detail": "After 35 laps",
      "drivers": [
        1
      ],
      "provenance": "official"
    },
    {
      "lap": 36,
      "kind": "retirement",
      "title": "GAS retires",
      "detail": "After 35 laps",
      "drivers": [
        10
      ],
      "provenance": "official"
    },
    {
      "lap": 37,
      "kind": "retirement",
      "title": "COL retires",
      "detail": "After 36 laps",
      "drivers": [
        43
      ],
      "provenance": "official"
    },
    {
      "lap": 49,
      "kind": "fastest_lap",
      "title": "Fastest lap: RUS",
      "detail": "1:44.916",
      "drivers": [
        63
      ],
      "provenance": "derived"
    },
    {
      "lap": 50,
      "kind": "retirement",
      "title": "BOT retires",
      "detail": "After 49 laps",
      "drivers": [
        77
      ],
      "provenance": "official"
    },
    {
      "lap": 51,
      "kind": "penalty",
      "title": "Penalty for COL",
      "detail": "FIA STEWARDS: 10 SECOND TIME PENALTY FOR CAR 43 (COL) - CAUSING A COLLISION (16:11:31)",
      "drivers": [
        43
      ],
      "provenance": "official"
    },
    {
      "lap": 51,
      "kind": "finish",
      "title": "RUS wins",
      "detail": "By 0.196 s from VER",
      "drivers": [
        63,
        3
      ],
      "provenance": "official"
    }
  ]
} as RaceStory;

export const takeawaysFan = {
  "session_key": 11377,
  "persona": "fan",
  "items": [
    {
      "id": "winner",
      "text": "George Russell won by 0.196 s from Max Verstappen.",
      "evidence": {
        "kind": "result",
        "lap": 51,
        "drivers": [
          63,
          3
        ],
        "anomaly_id": null
      },
      "provenance": "official"
    },
    {
      "id": "biggest_gain",
      "text": "Kimi Antonelli gained 12 places after lap 1 to finish 5th.",
      "evidence": {
        "kind": "driver",
        "lap": 1,
        "drivers": [
          12
        ],
        "anomaly_id": null
      },
      "provenance": "derived"
    },
    {
      "id": "safety_cars",
      "text": "Two Safety Car periods, laps 31\u201335 and 36\u201338, bunched the field.",
      "evidence": {
        "kind": "lap",
        "lap": 31,
        "drivers": [],
        "anomaly_id": null
      },
      "provenance": "official"
    },
    {
      "id": "closest_teammates",
      "text": "Haas teammates Esteban Ocon and Oliver Bearman finished 0.740 s apart.",
      "evidence": {
        "kind": "driver",
        "lap": 51,
        "drivers": [
          31,
          87
        ],
        "anomaly_id": null
      },
      "provenance": "official"
    },
    {
      "id": "fastest_lap",
      "text": "George Russell set the fastest lap, 1:44.916 on lap 49.",
      "evidence": {
        "kind": "lap",
        "lap": 49,
        "drivers": [
          63
        ],
        "anomaly_id": null
      },
      "provenance": "derived"
    },
    {
      "id": "retirements",
      "text": "Seven cars retired; the first stopped on lap 8.",
      "evidence": {
        "kind": "lap",
        "lap": 8,
        "drivers": [],
        "anomaly_id": null
      },
      "provenance": "official"
    }
  ]
} as Takeaways;

export const results = [
  {
    "position": 1,
    "driver_number": 63,
    "acronym": "RUS",
    "full_name": "George RUSSELL",
    "team_name": "Mercedes",
    "team_colour": "00D7B6",
    "laps": 51,
    "points": 25.0,
    "duration_s": 5882.143,
    "gap_to_leader_s": 0.0,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 2,
    "driver_number": 3,
    "acronym": "VER",
    "full_name": "Max VERSTAPPEN",
    "team_name": "Red Bull Racing",
    "team_colour": "4781D7",
    "laps": 51,
    "points": 18.0,
    "duration_s": 5882.339,
    "gap_to_leader_s": 0.196,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 3,
    "driver_number": 6,
    "acronym": "HAD",
    "full_name": "Isack HADJAR",
    "team_name": "Red Bull Racing",
    "team_colour": "4781D7",
    "laps": 51,
    "points": 15.0,
    "duration_s": 5892.847,
    "gap_to_leader_s": 10.704,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 4,
    "driver_number": 16,
    "acronym": "LEC",
    "full_name": "Charles LECLERC",
    "team_name": "Ferrari",
    "team_colour": "ED1131",
    "laps": 51,
    "points": 12.0,
    "duration_s": 5896.279,
    "gap_to_leader_s": 14.136,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 5,
    "driver_number": 12,
    "acronym": "ANT",
    "full_name": "Kimi ANTONELLI",
    "team_name": "Mercedes",
    "team_colour": "00D7B6",
    "laps": 51,
    "points": 10.0,
    "duration_s": 5896.655,
    "gap_to_leader_s": 14.512,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 6,
    "driver_number": 44,
    "acronym": "HAM",
    "full_name": "Lewis HAMILTON",
    "team_name": "Ferrari",
    "team_colour": "ED1131",
    "laps": 51,
    "points": 8.0,
    "duration_s": 5904.525,
    "gap_to_leader_s": 22.382,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 7,
    "driver_number": 41,
    "acronym": "LIN",
    "full_name": "Arvid LINDBLAD",
    "team_name": "Racing Bulls",
    "team_colour": "6C98FF",
    "laps": 51,
    "points": 6.0,
    "duration_s": 5913.302,
    "gap_to_leader_s": 31.159,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 8,
    "driver_number": 31,
    "acronym": "OCO",
    "full_name": "Esteban OCON",
    "team_name": "Haas F1 Team",
    "team_colour": "9C9FA2",
    "laps": 51,
    "points": 4.0,
    "duration_s": 5913.332,
    "gap_to_leader_s": 31.189,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 9,
    "driver_number": 87,
    "acronym": "BEA",
    "full_name": "Oliver BEARMAN",
    "team_name": "Haas F1 Team",
    "team_colour": "9C9FA2",
    "laps": 51,
    "points": 2.0,
    "duration_s": 5914.072,
    "gap_to_leader_s": 31.929,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 10,
    "driver_number": 55,
    "acronym": "SAI",
    "full_name": "Carlos SAINZ",
    "team_name": "Williams",
    "team_colour": "1868DB",
    "laps": 51,
    "points": 1.0,
    "duration_s": 5914.559,
    "gap_to_leader_s": 32.416,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 11,
    "driver_number": 27,
    "acronym": "HUL",
    "full_name": "Nico HULKENBERG",
    "team_name": "Audi",
    "team_colour": "F50537",
    "laps": 51,
    "points": 0.0,
    "duration_s": 5915.374,
    "gap_to_leader_s": 33.231,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 12,
    "driver_number": 30,
    "acronym": "LAW",
    "full_name": "Liam LAWSON",
    "team_name": "Racing Bulls",
    "team_colour": "6C98FF",
    "laps": 51,
    "points": 0.0,
    "duration_s": 5916.156,
    "gap_to_leader_s": 34.013,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 13,
    "driver_number": 81,
    "acronym": "PIA",
    "full_name": "Oscar PIASTRI",
    "team_name": "McLaren",
    "team_colour": "F47600",
    "laps": 51,
    "points": 0.0,
    "duration_s": 5918.544,
    "gap_to_leader_s": 36.401,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 14,
    "driver_number": 11,
    "acronym": "PER",
    "full_name": "Sergio PEREZ",
    "team_name": "Cadillac",
    "team_colour": "909090",
    "laps": 51,
    "points": 0.0,
    "duration_s": 5923.543,
    "gap_to_leader_s": 41.4,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 15,
    "driver_number": 5,
    "acronym": "BOR",
    "full_name": "Gabriel BORTOLETO",
    "team_name": "Audi",
    "team_colour": "F50537",
    "laps": 51,
    "points": 0.0,
    "duration_s": 5926.373,
    "gap_to_leader_s": 44.23,
    "gap_to_leader": null,
    "status": "Finished"
  },
  {
    "position": 16,
    "driver_number": 77,
    "acronym": "BOT",
    "full_name": "Valtteri BOTTAS",
    "team_name": "Cadillac",
    "team_colour": "909090",
    "laps": 49,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  },
  {
    "position": null,
    "driver_number": 43,
    "acronym": "COL",
    "full_name": "Franco COLAPINTO",
    "team_name": "Alpine",
    "team_colour": "00A1E8",
    "laps": 36,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  },
  {
    "position": null,
    "driver_number": 1,
    "acronym": "NOR",
    "full_name": "Lando NORRIS",
    "team_name": "McLaren",
    "team_colour": "F47600",
    "laps": 35,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  },
  {
    "position": null,
    "driver_number": 10,
    "acronym": "GAS",
    "full_name": "Pierre GASLY",
    "team_name": "Alpine",
    "team_colour": "00A1E8",
    "laps": 35,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  },
  {
    "position": null,
    "driver_number": 23,
    "acronym": "ALB",
    "full_name": "Alexander ALBON",
    "team_name": "Williams",
    "team_colour": "1868DB",
    "laps": 29,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  },
  {
    "position": null,
    "driver_number": 14,
    "acronym": "ALO",
    "full_name": "Fernando ALONSO",
    "team_name": "Aston Martin",
    "team_colour": "229971",
    "laps": 20,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  },
  {
    "position": null,
    "driver_number": 18,
    "acronym": "STR",
    "full_name": "Lance STROLL",
    "team_name": "Aston Martin",
    "team_colour": "229971",
    "laps": 7,
    "points": 0.0,
    "duration_s": null,
    "gap_to_leader_s": null,
    "gap_to_leader": null,
    "status": "DNF"
  }
] as SessionResult[];


// ------------------------------------------------------------------ Remaining pages (phase 8): hand-made, small

const REASON_BY_LAP: Record<number, string[]> = {
  1: ["lap_1", "no_lap_time"], 2: [], 3: [], 4: ["race_period:SC"], 5: ["pit_out_lap"], 6: [], 7: [], 8: ["in_lap"],
};
const LAP_TIMES = [null, 107.62, 107.37, 131.9, 118.2, 107.45, 107.9, 112.3];

/** GET /api/sessions/11377/laps?driver_number=3: eight laps with a mix of reasons. */
export const classifiedLaps = LAP_TIMES.map((time, i) => {
  const lap = i + 1;
  const reasons = REASON_BY_LAP[lap];
  return {
    driver_number: 3, lap_number: lap, date_start: `2026-09-26T11:${String(i * 2).padStart(2, "0")}:00Z`,
    lap_duration: time, duration_sector_1: time ? 35.1 : null, duration_sector_2: time ? 45.2 : null,
    duration_sector_3: time ? Math.round((time - 80.3) * 1000) / 1000 : null, i1_speed: 300, i2_speed: 210,
    st_speed: 331, is_pit_out_lap: lap === 5, clean: reasons.length === 0, reasons,
    flags: lap === 4 ? ["slower_than_107pct"] : [], valid_samples: 400, max_gap_s: 0.3,
  };
}) as ClassifiedLap[];

const stint = (n: number, compound: string, start: number, end: number, median: number, deg: number | null) => ({
  stint_number: n, compound, lap_start: start, lap_end: end, clean_laps: end - start, median_clean_s: median,
  degradation_s_per_lap: deg,
});

/** GET /api/sessions/11377/pace */
export const pace = {
  session_key: 11377, total_laps: 102, clean_laps: 78, ranked: 2,
  drivers: [
    { driver_number: 3, acronym: "VER", team_colour: "3671C6", laps: 51, clean_laps: 40, excluded_laps: 11,
      excluded: { lap_1: 1, pit_out_lap: 1, in_lap: 1, "race_period:SC": 8 }, best_clean_s: 107.37,
      best_clean_lap: 27, median_clean_s: 107.9, std_s: 0.41, mad_s: 0.3, rank: 1, behind_best_median_s: 0,
      stints: [stint(1, "MEDIUM", 1, 24, 107.8, 0.021), stint(2, "HARD", 25, 51, 108.0, null)] },
    { driver_number: 63, acronym: "RUS", team_colour: "00D7B6", laps: 51, clean_laps: 38, excluded_laps: 13,
      excluded: { lap_1: 1, pit_out_lap: 2, in_lap: 2, "race_period:SC": 8 }, best_clean_s: 107.61,
      best_clean_lap: 30, median_clean_s: 108.35, std_s: 0.52, mad_s: 0.4, rank: 2, behind_best_median_s: 0.45,
      stints: [stint(1, "MEDIUM", 1, 30, 108.2, 0.03)] },
  ],
  provenance: { pace: "derived", degradation: "Trend of clean-lap times within a stint; fuel burn-off is mixed in." },
} as Pace;

const ramp = (n: number, f: (i: number) => number | null) => Array.from({ length: n }, (_, i) => f(i));
const zoneMetrics = (onset: number, speed: number) => ({
  onset_m: onset, braking_distance_m: 95, braking_duration_s: 2.1, min_speed_kmh: speed, min_speed_m: onset + 110,
  throttle_pickup_m: onset + 140, min_gear: 2, avg_speed_kmh: 160, max_speed_kmh: 318,
});

/** GET /api/analytics/lap-analysis?driver_number=3&lap_number=27 */
export const lapAnalysis = {
  lap: { driver_number: 3, acronym: "VER", lap_number: 27, lap_duration: 107.37, sectors: [35.1, 45.2, 27.07],
         speed_traps: { i1: 300, i2: 210, st: 331 }, clean: true, reasons: [], flags: [],
         conditions: { compound: "MEDIUM", tyre_age_laps: 12, track_temperature_c: 38.4 } },
  zones: [
    { number: 1, label: "Turn 1", start_m: 820, min_m: 930, ...zoneMetrics(820, 92) },
    { number: 2, label: "Turn 3", start_m: 1650, min_m: 1760, ...zoneMetrics(1650, 78) },
  ],
  full_throttle_share: 0.63, braking_events: 2, max_speed_kmh: 331, max_rpm: 11843,
  gear_usage: { "2": 0.08, "7": 0.35, "8": 0.57 }, rpm_by_gear: { "2": 9800, "8": 11100 },
  stint: { stint_number: 1, compound: "MEDIUM", clean_laps: [2, 3, 6], consistency: { laps: 3, std_s: 0.12, mad_s: 0.1 },
           degradation_s_per_lap: 0.021, note: "Three clean laps in the stint." },
  trace: {
    distance_m: ramp(40, (i) => i * 150),
    speed: ramp(40, (i) => 120 + (i % 10) * 20), throttle: ramp(40, (i) => (i % 8 < 5 ? 100 : 20)),
    brake: ramp(40, (i) => (i % 8 === 6 ? 100 : 0)), gear: ramp(40, (i) => 3 + (i % 6)),
  },
  resolution_m: 25, limitations: ["Distance is integrated from speed, so positions along the lap are approximate."],
} as LapAnalysis;

/** GET /api/analytics/driver-comparison?driver_a=3&driver_b=63 */
export const comparison = {
  laps: {
    a: { driver_number: 3, acronym: "VER", lap_number: 27, lap_duration: 107.37, clean: true, reasons: [],
         conditions: { compound: "MEDIUM", tyre_age_laps: 12, track_temperature_c: 38.4 } },
    b: { driver_number: 63, acronym: "RUS", lap_number: 30, lap_duration: 107.61, clean: true, reasons: [],
         conditions: { compound: "MEDIUM", tyre_age_laps: 15, track_temperature_c: 38.9 } },
    selection: "Each driver's fastest clean lap.", reference: "VER",
  },
  lap_delta_s: -0.24, sector_deltas_s: [-0.05, -0.12, -0.07], speed_trap_deltas_kmh: { i1: 2, i2: -1, st: 3 },
  segments: [
    { kind: "corner", label: "Turn 1", start_m: 800, end_m: 1000, time_delta_s: -0.08 },
    { kind: "straight", label: "Straight 1", start_m: 1000, end_m: 1600, time_delta_s: 0.03 },
  ],
  biggest_losses: [{ kind: "straight", label: "Straight 1", start_m: 1000, end_m: 1600, time_delta_s: 0.03 }],
  biggest_gains: [{ kind: "corner", label: "Turn 1", start_m: 800, end_m: 1000, time_delta_s: -0.08 }],
  zones: [{ number: 1, label: "Turn 1", start_m: 820, min_m: 930, a: zoneMetrics(820, 92), b: zoneMetrics(832, 90),
            deltas: { onset_m: -12, braking_duration_s: 0.05, min_speed_kmh: 2, throttle_pickup_m: -6 } }],
  full_throttle_share: { "3": 0.63, "63": 0.61 },
  trace: {
    distance_m: ramp(40, (i) => i * 150), delta_s: ramp(40, (i) => -0.006 * i),
    speed_a: ramp(40, (i) => 120 + (i % 10) * 20), speed_b: ramp(40, (i) => 118 + (i % 10) * 20),
    throttle_a: ramp(40, (i) => (i % 8 < 5 ? 100 : 20)), throttle_b: ramp(40, (i) => (i % 8 < 5 ? 100 : 25)),
    brake_a: ramp(40, (i) => (i % 8 === 6 ? 100 : 0)), brake_b: ramp(40, (i) => (i % 8 === 6 ? 100 : 0)),
  },
  resolution_m: 25, limitations: [],
} as Comparison;

const detectionRun = (status: string) => ({
  detection_run_id: "6b1d6a0e-52a1-4b57-9b53-7f1b6a0f9a11", status, method_version: "robust-z-1",
  started_at: "2026-12-01T10:00:00Z", finished_at: status === "RUNNING" ? null : "2026-12-01T10:00:09Z", error: null,
  summary: { by_severity: { low: 3, medium: 2, high: 1 }, by_type: { speed_deficit: 2, lap_time_outlier: 4 },
             laps_analysed: 102, drivers_analysed: 2, anomalies: 6 },
});

export const anomalyItem = {
  anomaly_id: "0f7c1d52-8a2e-4c0e-9a3c-3c5f4d6e7a01", detection_run_id: "6b1d6a0e-52a1-4b57-9b53-7f1b6a0f9a11",
  driver_number: 3, acronym: "VER", lap_number: 27, start_date: "2026-09-26T11:50:12Z", end_date: "2026-09-26T11:50:14Z",
  start_distance_m: 1650, end_distance_m: 1900, anomaly_type: "speed_deficit", observed_value: 182.4,
  baseline_value: 204.8, robust_z: 4.7, severity: "high", method: "robust_z", method_version: "robust-z-1",
  context: { race_situation: "Green flag running", where: ["Turn 3"], threshold: "z above 3.5",
             conditions: { compound: "MEDIUM", tyre_age_laps: 12, track_temperature_c: 38.4 }, flags: [] },
  explanation: "VER was 22.4 km/h slower than their own baseline through Turn 3 on lap 27. "
    + "Speed was 182.4 km/h against a baseline of 204.8 km/h.",
} as Anomaly;

/** GET /api/anomalies?session_key=11377 */
export const anomalyList = {
  session_key: 11377, method_version: "robust-z-1", latest_run: detectionRun("COMPLETED"),
  last_completed_run: detectionRun("COMPLETED"), total: 1, limit: 50, offset: 0, items: [anomalyItem],
} as AnomalyList;

/** A session nobody has run detection on. */
export const anomalyListEmpty = {
  session_key: 11377, method_version: "robust-z-1", latest_run: null, last_completed_run: null, total: 0, limit: 50,
  offset: 0, items: [],
} as AnomalyList;

/** GET /api/anomalies/{id}: the single anomaly carries the speed segment. */
export const anomaly = {
  ...anomalyItem,
  context: {
    ...anomalyItem.context,
    segment: {
      distance_m: ramp(10, (i) => 1650 + i * 25), observed_kmh: ramp(10, (i) => 190 - i * 4),
      baseline_kmh: ramp(10, (i) => 205 - i * 3),
    },
  },
} as Anomaly;

/** A replay under way: the producer is publishing and the consumer is a little behind. */
export const replayStatusRunning = {
  ...replayStatus,
  producer: { alive: true, age_s: 1.2, state: "running", active_replay_id: "16f41ef0-bcc2-4568-a687-683214ad0042" },
  consumer: { ...replayStatus.consumer, lag: { "f1.telemetry.raw[0]": 120 } },
  run: { ...replayStatus.run, status: "RUNNING", mode: "paced", events_published: 2100, finished_at: null },
  progress: { processed: 2000, inserted: 1998, duplicates: 2, placeholders: 1 },
  replay_clock: "2026-09-26T12:01:10Z",
} as ReplayStatus;
