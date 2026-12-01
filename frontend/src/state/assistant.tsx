/**
 * The assistant's conversation about the race on screen, started afresh when the session changes (spec §11.6, §13):
 * the questions asked, each with the persona it was asked as, its answer (or a saved example answer) and any error,
 * plus whether the drawer is open. Every question carries the page, the dashboard's lap and the header's drivers, so
 * the assistant knows what's on screen.
 * One question at a time: a slow answer (5–30 s, or a backend waking up) must never let a second one through.
 */
import {
  createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

import { ApiError } from "../api/client";
import type { AiAnswer, ExampleItem, Page, Persona, SavedAnswer } from "../api/types";
import { CONNECTION_HINT } from "../components/ui/ErrorState";
import { useAskAssistant } from "../hooks/queries";
import { useDashboard } from "./dashboard";
import { usePersona } from "./preferences";
import { useUrlState } from "./urlState";

export interface Turn {
  id: string;
  question: string;
  persona: Persona;
  status: "pending" | "done" | "error";
  answer?: AiAnswer;
  saved?: SavedAnswer;
  error?: string;
}

export interface Assistant {
  open: boolean;
  setOpen(v: boolean): void;
  turns: Turn[];
  pending: boolean;
  ask(question: string): void;
  showSaved(item: ExampleItem): void;
  clear(): void;
}

/** The panel, and the header button that opens it below xl (it gets focus back when the drawer closes). */
export const ASSISTANT_PANEL_ID = "assistant-panel";
export const ASSISTANT_TOGGLE_ID = "assistant-toggle";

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

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { persona } = usePersona();
  const { drivers } = useUrlState();
  const { sessionKey, state } = useDashboard();
  const lap = state.data?.lap;
  const { mutateAsync } = useAskAssistant();

  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  // A conversation is about one race. Switching session starts a new one (numbered, so a question still on its way
  // for the old race neither shows up under the new one nor holds up the next question).
  const [conversation, setConversation] = useState({ sessionKey, number: 0 });
  if (conversation.sessionKey !== sessionKey) {
    setConversation({ sessionKey, number: conversation.number + 1 });
    setTurns([]);
  }
  // The question waiting for its answer. State lags a render behind; the ref closes the gap between two key presses
  // in the same frame.
  const busy = useRef<{ id: string; conversation: number } | null>(null);
  const nextId = useRef(0);

  const ask = useCallback((question: string) => {
    const text = question.trim();
    if (!text || busy.current?.conversation === conversation.number || sessionKey === undefined) return;
    const id = String((nextId.current += 1));
    const asked = { id, conversation: conversation.number };
    busy.current = asked;
    // The persona at the moment of asking: a switch while the answer is on its way doesn't relabel it.
    setTurns((all) => [...all, { id, question: text, persona, status: "pending" }]);
    setOpen(true);
    // Ids are never reused, so an answer whose turn went with an earlier conversation changes nothing.
    const settle = (patch: Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
    mutateAsync({
      session_key: sessionKey,
      question: text,
      persona,
      page: pageOf(pathname),
      at_lap: lap || undefined,  // lap 0: the replay has only just started, so there's no lap to ask about
      drivers: drivers.length ? drivers : undefined,
    })
      .then(
        (answer) => settle({ status: "done", answer }),
        (error: unknown) => settle({ status: "error", error: errorText(error) }),
      )
      .finally(() => {
        if (busy.current === asked) busy.current = null;  // a newer conversation's question may be waiting now
      });
  }, [conversation.number, sessionKey, persona, pathname, lap, drivers, mutateAsync]);

  const showSaved = useCallback((item: ExampleItem) => {
    if (!item.saved) return;
    const saved = item.saved;
    const id = String((nextId.current += 1));
    setTurns((all) => [...all, { id, question: item.question, persona, status: "done", saved }]);
    setOpen(true);
  }, [persona]);

  const clear = useCallback(() => setTurns([]), []);

  const pending = turns.some((turn) => turn.status === "pending");
  const value = useMemo(() => ({ open, setOpen, turns, pending, ask, showSaved, clear }),
    [open, turns, pending, ask, showSaved, clear]);
  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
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
  const open = useOptionalAssistant()?.open ?? false;
  return open && !docked;
}
