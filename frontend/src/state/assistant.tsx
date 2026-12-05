/**
 * The assistant's conversation about the race on screen, started afresh when the session changes (spec §11.6, §13):
 * the questions asked, each with the persona it was asked as, its answer (or a saved example answer) and any error,
 * plus whether the drawer is open. Every question carries the page, the dashboard's lap and the header's drivers, so
 * the assistant knows what's on screen. In Live mode it also carries the cutoff (spec §7.4), and so does each earlier
 * turn sent as history, so an answer from later in the race (or the full race) never reaches a live question.
 * One question at a time: a slow answer (5–30 s, or a backend waking up) must never let a second one through.
 */
import {
  createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

import { ApiError } from "../api/client";
import type { AiAnswer, CardId, ExampleItem, HistoryTurn, Page, Persona, ProgressEvent, SavedAnswer } from "../api/types";
import { CONNECTION_HINT } from "../components/ui/ErrorState";
import { useAskAssistant } from "../hooks/queries";
import { useDashboard } from "./dashboard";
import { usePersona } from "./preferences";
import { useUrlState } from "./urlState";
import { useView } from "./view";

export interface Turn {
  id: string;
  question: string;
  persona: Persona;
  status: "pending" | "done" | "error";
  steps: ProgressEvent[];  // the pipeline's steps so far, while pending; reset when the turn settles
  startedAt: number;  // Date.now() when the question was asked
  card?: CardId;
  cutoff?: number;  // the live cutoff it was asked at; undefined for the full race (a saved answer is full race)
  answer?: AiAnswer;
  saved?: SavedAnswer;
  error?: string;
}

export interface AskOptions {
  card?: CardId;  // the card the question comes from; implies standalone
  atLap?: boolean;  // send the dashboard's lap (default true)
  withDrivers?: boolean;  // send the chosen drivers (default true)
  standalone?: boolean;  // start a new topic: carry no history (default false)
  drivers?: number[];  // send these cars instead of the header's
  laps?: number[];  // the laps the question is about
}

export interface Assistant {
  open: boolean;
  setOpen(v: boolean): void;
  turns: Turn[];
  pending: boolean;
  ask(question: string, options?: AskOptions): void;
  showSaved(item: ExampleItem): void;
  clear(): void;
  /** What the next typed question would carry: how many earlier turns, and the newest one's question. */
  followUp: { count: number; last?: string };
  newTopic(): void;  // the next question carries no history
  fullPage: boolean;  // the assistant has its own page
}

const HISTORY_TURNS = 2;
const HISTORY_ANSWER_CHARS = 4000;

/** The panel, and the header button that opens it below xl (it gets focus back when the drawer closes). */
export const ASSISTANT_PANEL_ID = "assistant-panel";
export const ASSISTANT_TOGGLE_ID = "assistant-toggle";
/** The question box: Ask Buddy focuses it where the panel is docked and always in view. */
export const ASSISTANT_BOX_ID = "assistant-box";

/** The page a question is asked from, as the API names it; undefined for any other path. */
export function pageOf(pathname: string): Page | undefined {
  if (pathname === "/") return "overview";
  if (pathname === "/driver" || pathname.startsWith("/driver/")) return "driver";
  if (pathname === "/compare") return "compare";
  if (pathname.startsWith("/anomalies")) return "anomalies";
  if (pathname === "/replay") return "replay";
  if (pathname === "/assistant") return "assistant";
  return undefined;
}

const errorText = (error: unknown): string => (error instanceof ApiError ? error.message : CONNECTION_HINT);

const AssistantContext = createContext<Assistant | null>(null);

interface AssistantDraft {
  draft: string;
  setDraft(text: string): void;
}

// The text in the question box, shared by the docked panel and the full page. Its own context: a keystroke must
// re-render the question box only, not every component that reads the assistant (the whole page, with its charts).
const AssistantDraftContext = createContext<AssistantDraft | null>(null);

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { persona } = usePersona();
  const { drivers } = useUrlState();
  const { sessionKey, state } = useDashboard();
  const lap = state.data?.lap;
  const { cutoff, pending: lapUnknown } = useView();
  const { mutateAsync } = useAskAssistant();
  const fullPage = pathname === "/assistant";

  const [open, setOpen] = useState(false);
  // Entering the full page closes the drawer, so going back to the Overview doesn't pop it open over the page.
  if (fullPage && open) setOpen(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  // Turns with an id below this belong to an earlier topic and are not sent as history.
  const [topicStart, setTopicStart] = useState(0);
  const [draft, setDraft] = useState("");
  // A conversation is about one race. Switching session starts a new one (numbered, so a question still on its way
  // for the old race neither shows up under the new one nor holds up the next question).
  const [conversation, setConversation] = useState({ sessionKey, number: 0 });
  if (conversation.sessionKey !== sessionKey) {
    setConversation({ sessionKey, number: conversation.number + 1 });
    setTurns([]);
    setTopicStart(0);
  }
  // The question waiting for its answer. State lags a render behind; the ref closes the gap between two key presses
  // in the same frame.
  const busy = useRef<{ id: string; conversation: number } | null>(null);
  const nextId = useRef(0);

  // The last answered turns of the current topic, oldest first: what a typed follow-up carries.
  const history = useMemo<HistoryTurn[]>(() => {
    const answered: HistoryTurn[] = [];
    for (const turn of turns) {
      const answer = turn.answer?.answer_markdown ?? turn.saved?.answer_markdown;
      if (Number(turn.id) >= topicStart && turn.status === "done" && answer) {
        answered.push({
          question: turn.question, answer: answer.slice(0, HISTORY_ANSWER_CHARS),
          ...(turn.cutoff !== undefined && { cutoff_lap: turn.cutoff }),
        });
      }
    }
    return answered.slice(-HISTORY_TURNS);
  }, [turns, topicStart]);

  const ask = useCallback((question: string, options: AskOptions = {}) => {
    const text = question.trim();
    // Live mode before the lap on screen is known: a question now would be answered with the whole race.
    if (!text || busy.current?.conversation === conversation.number || sessionKey === undefined || lapUnknown) return;
    const { card, atLap = true, withDrivers = true } = options;
    const standalone = options.standalone || card !== undefined;
    const id = String((nextId.current += 1));
    const asked = { id, conversation: conversation.number };
    busy.current = asked;
    // A standalone question starts a topic: a typed follow-up after it continues from it.
    if (standalone) setTopicStart(Number(id));
    // The persona at the moment of asking: a switch while the answer is on its way doesn't relabel it.
    setTurns((all) => [...all, { id, question: text, persona, status: "pending", steps: [], startedAt: Date.now(), card, cutoff }]);
    if (!fullPage) setOpen(true);  // the full page has no drawer to open
    // Ids are never reused, so an answer or step whose turn went with an earlier conversation changes nothing.
    const patchTurn = (change: (turn: Turn) => Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...change(turn) } : turn)));
    const settle = (patch: Partial<Turn>) => patchTurn(() => ({ ...patch, steps: [] }));
    mutateAsync({
      query: {
        session_key: sessionKey,
        question: text,
        persona,
        page: pageOf(pathname),
        // lap 0: the replay has only just started, so there's no lap to ask about
        at_lap: atLap ? lap || undefined : undefined,
        drivers: options.drivers ?? (withDrivers && drivers.length ? drivers : undefined),
        laps: options.laps?.length ? options.laps : undefined,
        history: standalone || !history.length ? undefined : history,
        card,
        cutoff_lap: cutoff,
      },
      onStep: (event) => patchTurn((turn) => (turn.status === "pending" ? { steps: [...turn.steps, event] } : {})),
    })
      .then(
        (answer) => settle({ status: "done", answer }),
        (error: unknown) => settle({ status: "error", error: errorText(error) }),
      )
      .finally(() => {
        if (busy.current === asked) busy.current = null;  // a newer conversation's question may be waiting now
      });
  }, [conversation.number, sessionKey, persona, pathname, lap, cutoff, lapUnknown, drivers, history, mutateAsync,
    fullPage]);

  const showSaved = useCallback((item: ExampleItem) => {
    if (!item.saved) return;
    const saved = item.saved;
    const id = String((nextId.current += 1));
    setTurns((all) => [...all, { id, question: item.question, persona, status: "done", steps: [], startedAt: Date.now(), saved }]);
    if (!fullPage) setOpen(true);
  }, [persona, fullPage]);

  // Clearing also forgets the question still on its way: its answer finds no turn, and the next question isn't held up.
  const clear = useCallback(() => {
    busy.current = null;
    setConversation((c) => ({ ...c, number: c.number + 1 }));
    setTurns([]);
    setTopicStart(0);
  }, []);
  const newTopic = useCallback(() => setTopicStart(nextId.current + 1), []);

  const followUp = useMemo(() => ({ count: history.length, last: history.at(-1)?.question }), [history]);

  const pending = turns.some((turn) => turn.status === "pending");
  // Live mode shows no answer given with more of the race than it knows (a full-race "Russell won" or a later lap's).
  const shown = useMemo(() => (cutoff === undefined ? turns
    : turns.filter((turn) => turn.cutoff !== undefined && turn.cutoff <= cutoff)), [turns, cutoff]);
  const value = useMemo(
    () => ({ open, setOpen, turns: shown, pending, ask, showSaved, clear, followUp, newTopic, fullPage }),
    [open, shown, pending, ask, showSaved, clear, followUp, newTopic, fullPage]);
  const draftValue = useMemo(() => ({ draft, setDraft }), [draft]);
  return (
    <AssistantContext.Provider value={value}>
      <AssistantDraftContext.Provider value={draftValue}>{children}</AssistantDraftContext.Provider>
    </AssistantContext.Provider>
  );
}

/** The question box's text, shared by the docked panel and the full page. */
export function useAssistantDraft(): AssistantDraft {
  const draft = useContext(AssistantDraftContext);
  if (!draft) throw new Error("useAssistantDraft needs an AssistantProvider.");
  return draft;
}

export function useAssistant(): Assistant {
  const assistant = useContext(AssistantContext);
  if (!assistant) throw new Error("useAssistant needs an AssistantProvider.");
  return assistant;
}

/** The assistant, or null where there is none (a card rendered on its own, as in its tests). */
export const useOptionalAssistant = (): Assistant | null => useContext(AssistantContext);

// Tailwind's xl breakpoint: from here the panel is docked beside the cards; below it, a drawer or a sheet.
const DOCKED_QUERY = "(min-width: 80rem)";

function subscribeDocked(onChange: () => void): () => void {
  try {
    const query = window.matchMedia(DOCKED_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  } catch {
    return () => {};
  }
}

function dockedNow(): boolean {
  try {
    return window.matchMedia(DOCKED_QUERY).matches;
  } catch {
    return false;
  }
}

/** True while the window is wide enough for the docked panel. */
export const useDocked = (): boolean => useSyncExternalStore(subscribeDocked, dockedNow);

/** True while the panel is open as a modal drawer or sheet (below xl): the page behind it is then inert. */
export function useAssistantModal(): boolean {
  const docked = useDocked();
  const assistant = useOptionalAssistant();
  return (assistant?.open ?? false) && !docked && !assistant?.fullPage;
}

/**
 * What "Ask Buddy" does: where the panel is docked (xl), focus its question box; elsewhere open the drawer or sheet,
 * which focuses the box itself.
 */
export function useSummonAssistant(): () => void {
  const { setOpen } = useAssistant();
  const docked = useDocked();
  return useCallback(() => {
    if (docked) document.getElementById(ASSISTANT_BOX_ID)?.focus();
    else setOpen(true);
  }, [docked, setOpen]);
}
