/** What each dashboard card asks the assistant (spec §13), and the card's name for the button's accessible label. */
import type { CardId } from "../../api/types";

export interface CardAsk {
  question: (p: { lap?: number; driver?: string }) => string;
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
};
