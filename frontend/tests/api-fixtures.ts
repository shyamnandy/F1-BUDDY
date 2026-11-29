// Shapes copied from the real API responses for session 11377 (backend/app/schemas/api.py).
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
