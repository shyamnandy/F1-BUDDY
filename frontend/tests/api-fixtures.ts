// Shapes copied from the real API responses for session 11377 (backend/app/schemas/api.py and ai.py).
import type {
  AiAnswer, AiExamples, AnswerTrace, RaceProgress, RaceState, RaceStory, Sectors, SessionDetail, SessionResult, Takeaways,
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

