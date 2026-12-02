/** What each dashboard card asks the assistant (spec §13), and the card's name for the button's accessible label. */
import type { CardId } from "../../api/types";

export interface CardAsk {
  question: (p: { lap?: number; driver?: string; other?: string; subject?: string }) => string;
  atLap: boolean;  // the question is about the dashboard's lap, so it carries it
  withDrivers: boolean;  // the question is about the chosen cars, so it carries them
}

export const CARD_ASKS: Record<CardId, CardAsk> = {
  takeaways: { question: () => "Explain the key takeaways of this race.", atLap: false, withDrivers: false },
  result: {
    question: () => "Explain the official result: who won, by how much, and who didn't finish?",
    atLap: false, withDrivers: false,
  },
  race_story: { question: () => "Walk me through the key moments of this race.", atLap: false, withDrivers: false },
  running_order: { question: ({ lap }) => `Explain the running order at lap ${lap}.`, atLap: true, withDrivers: false },
  positions: { question: () => "How did the positions change during the race?", atLap: false, withDrivers: true },
  gaps: {
    question: () => "How did the gaps to the leader develop during the race?", atLap: false, withDrivers: true,
  },
  highlights: {
    question: () => "Tell me about this race's highlights: the fastest lap, the top speed and the biggest gain.",
    atLap: false, withDrivers: false,
  },
  tyre_strategy: { question: () => "How did the tyre strategies shape the result?", atLap: false, withDrivers: true },
  teammates: {
    question: () => "Which teammate battles were closest, and what decided them?", atLap: false, withDrivers: false,
  },
  sectors: {
    question: () => "Who was fastest in each sector, and where did the top drivers differ?",
    atLap: false, withDrivers: true,
  },
  speed_trace: {
    question: ({ driver, lap }) => `Analyse ${driver}'s speed trace on lap ${lap}.`, atLap: true, withDrivers: true,
  },
  kpis: {
    question: () => "What data backs this race analysis, and how much of it is clean?", atLap: false, withDrivers: false,
  },
  pace: {
    question: () => "Compare the drivers' race pace: best and median clean laps, consistency and the laps left out.",
    atLap: false, withDrivers: true,
  },
  strongest_anomalies: {
    question: () => "Explain the strongest anomalies in this race.", atLap: false, withDrivers: false,
  },
  data_trust: {
    question: () => "How complete and trustworthy is the data behind this race?", atLap: false, withDrivers: false,
  },
  driver_summary: { question: ({ driver }) => `Summarise ${driver}'s race.`, atLap: false, withDrivers: true },
  lap_times: {
    question: ({ driver }) => `How did ${driver}'s lap times develop over the race?`, atLap: false, withDrivers: true,
  },
  driver_laps: {
    question: ({ driver }) => `Which of ${driver}'s laps were clean, and why were the others left out?`,
    atLap: false, withDrivers: true,
  },
  driver_stints: {
    question: ({ driver }) => `How did ${driver}'s stints and tyre degradation go?`, atLap: false, withDrivers: true,
  },
  lap_analysis: {
    question: ({ driver, lap }) => `Analyse ${driver}'s lap ${lap}: braking, corners and throttle.`,
    atLap: false, withDrivers: true,
  },
  comparison: {
    question: ({ driver, other }) => `Compare ${driver} and ${other} on the laps compared.`,
    atLap: false, withDrivers: true,
  },
  comparison_delta: {
    question: ({ driver, other }) => `Where did ${driver} gain and lose time against ${other} over the lap?`,
    atLap: false, withDrivers: true,
  },
  comparison_traces: {
    question: ({ driver, other }) => `How did ${driver}'s and ${other}'s speed, throttle and braking differ?`,
    atLap: false, withDrivers: true,
  },
  comparison_segments: {
    question: ({ driver, other }) => `Which corners and straights decided the gap between ${driver} and ${other}?`,
    atLap: false, withDrivers: true,
  },
  comparison_corners: {
    question: ({ driver, other }) =>
      `Compare ${driver} and ${other} corner by corner: braking points and minimum speeds.`,
    atLap: false, withDrivers: true,
  },
  anomaly_list: {
    question: () => "Which anomalies stand out in this race, and what might explain them?",
    atLap: false, withDrivers: false,
  },
  anomaly_detail: { question: ({ subject }) => `Explain this anomaly: ${subject}.`, atLap: false, withDrivers: false },
  replay_status: {
    question: () => "What is the replay pipeline doing, and is the data complete?", atLap: false, withDrivers: false,
  },
  telemetry: {
    question: ({ driver, lap }) => `Analyse ${driver}'s telemetry on lap ${lap}.`, atLap: true, withDrivers: true,
  },
};

/** The card titles, as the backend names them (its CARDS table). */
export const CARD_TITLES: Record<CardId, string> = {
  takeaways: "Key takeaways",
  result: "Result",
  race_story: "Race story",
  running_order: "Running order",
  positions: "Positions",
  gaps: "Gap to the leader",
  highlights: "Highlights",
  tyre_strategy: "Tyre strategy",
  teammates: "Teammate battles",
  sectors: "Sector times",
  speed_trace: "Speed trace",
  kpis: "Data at a glance",
  pace: "Race pace",
  strongest_anomalies: "Strongest anomalies",
  data_trust: "Data trust",
  driver_summary: "Driver summary",
  lap_times: "Lap times",
  driver_laps: "Laps",
  driver_stints: "Stints",
  lap_analysis: "Lap analysis",
  comparison: "Laps compared",
  comparison_delta: "Delta over the lap",
  comparison_traces: "Speed, throttle and brake",
  comparison_segments: "Where the time went",
  comparison_corners: "Corner by corner",
  anomaly_list: "Anomalies",
  anomaly_detail: "Anomaly",
  replay_status: "Replay status",
  telemetry: "Telemetry",
};
