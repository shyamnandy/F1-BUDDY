/**
 * The assistant panel (spec §11, §13 "AI Race Engineer"): docked beside the cards from xl; below that, a drawer
 * from the right (md) or a full-screen sheet (phones), opened from the header and modal while open. Top to bottom:
 * the persona it answers as, what it's asked about, the persona's example questions until the first question, the
 * conversation, and the question box with the free-tier notice (§11.8).
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

import type { AiExamples, ExampleItem, Persona } from "../../api/types";
import { useAiExamples, useDrivers } from "../../hooks/queries";
import {
  ASSISTANT_PANEL_ID, ASSISTANT_TOGGLE_ID, useAssistant, useAssistantModal, useDocked, type Turn,
} from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { usePersona } from "../../state/preferences";
import { useUrlState } from "../../state/urlState";
import { Badge } from "../ui/Badge";
import { HistoricalReplayBadge } from "../ui/HistoricalReplayBadge";
import { Skeleton } from "../ui/Skeleton";
import { AnswerView, PERSONA_LABELS } from "./AnswerView";
import { Sparkle } from "./AskAboutThis";

const MAX_CHARS = 500;
const COUNT_ABOVE = 400;
const DOCKED_GAP = 16;  // px between the docked panel and the window's edges (xl:top-4)
const DOCKED_MIN_HEIGHT = 360;  // px: on a very short window the panel may run past the fold rather than shrink
const THINKING = "Thinking… usually 5–20 s";
const FREE_TIER_NOTICE = "Questions are sent to Google's Gemini API free tier, and Google may use them to improve "
  + "its products. Don't enter personal information.";

// One element in every layout, so the draft, the scroll position and focus survive a resize across xl.
const PANEL = [
  // Phones: a full-screen sheet.
  "fixed inset-0 z-50 flex flex-col bg-card text-fg",
  // md: a 420 px drawer on the right, over the dimmed page.
  "md:left-auto md:w-[420px] md:border-l md:border-card-line md:shadow-2xl",
  // xl: docked in the shell's right column, sticky while the cards scroll.
  "xl:sticky xl:inset-auto xl:top-4 xl:z-auto xl:max-h-[calc(100dvh-2rem)] xl:w-auto xl:self-start",
  "xl:rounded-xl xl:border xl:shadow-card",
  // Opening slides it in: up from the bottom as a sheet, in from the right as a drawer.
  "max-xl:transition-[translate] max-xl:duration-300 max-xl:ease-out max-xl:starting:translate-y-full",
  "md:max-xl:starting:translate-x-full md:max-xl:starting:translate-y-0",
].join(" ");

const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const TEXT_BUTTON = "min-h-9 shrink-0 rounded-md px-1 text-[13px] font-semibold text-accent-ink hover:underline "
  + `disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:no-underline ${RING}`;
const ROUND_BUTTON = "inline-flex size-10 items-center justify-center rounded-full text-fg transition-colors "
  + `hover:bg-seg ${RING}`;
const EXAMPLE = "block w-full rounded-xl border border-line bg-card px-3 py-2.5 text-left transition "
  + `hover:bg-bubble active:scale-[0.99] ${RING}`;
const BOX = "block max-h-40 min-h-11 w-full resize-none bg-transparent px-3.5 pt-2.5 text-[15px] leading-snug "
  + "text-fg field-sizing-content placeholder:text-muted focus:outline-none";
const SEND = "min-h-9 rounded-full bg-accent-fill px-4 text-[13px] font-semibold text-white transition "
  + "active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 "
  + `${RING} focus-visible:ring-offset-2 focus-visible:ring-offset-card`;

const other = (persona: Persona): Persona => (persona === "fan" ? "engineer" : "fan");

const CloseIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" className="size-[18px]">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const NoticeIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-amber" fill="currentColor">
    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm-.75 3h1.5v4.5h-1.5V4.5Zm0 6h1.5V12h-1.5v-1.5Z" />
  </svg>
);

/** "2026 Baku Race · lap 30 · VER, RUS": the session, the dashboard's lap (none at lap 0) and the chosen cars. */
function useContextLine(): string | undefined {
  const { sessionKey, session, state } = useDashboard();
  const { drivers } = useUrlState();
  const roster = useDrivers(sessionKey).data;
  const detail = session.data;
  if (!detail) return undefined;
  const name = [detail.year, detail.location, detail.session_name].filter((part) => part !== null && part !== "")
    .join(" ");
  const lap = state.data?.lap;
  const cars = drivers.map((n) => roster?.find((d) => d.driver_number === n)?.name_acronym
    ?? state.data?.order.find((row) => row.driver_number === n)?.acronym ?? String(n));
  return [name, lap ? `lap ${lap}` : "", cars.join(", ")].filter(Boolean).join(" · ");
}

function Examples({ query, onPick }: { query: UseQueryResult<AiExamples>; onPick(item: ExampleItem): void }) {
  const headingId = useId();
  if (query.isLoading) return <Skeleton className="mb-4 h-40" label="Loading example questions" />;
  if (query.isError) {
    return (
      <p className="mb-4 text-[13px] text-muted">
        Example questions aren't available right now. You can still ask your own.
      </p>
    );
  }
  const items = query.data?.items ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="mb-4">
      <h3 id={headingId} className="text-[13px] font-semibold text-muted">Example questions</h3>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li key={item.question}>
            <button type="button" className={EXAMPLE} onClick={() => onPick(item)}>
              <span className="flex min-h-5 items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-muted">{item.segment}</span>
                {item.saved && <Badge tone="derived">Saved answer</Badge>}
              </span>
              <span className="mt-0.5 block text-[15px] leading-snug text-fg">{item.question}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TurnView({ turn }: { turn: Turn }) {
  return (
    <div className="space-y-2">
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent-fill px-3.5 py-2 text-white">
        <span className="sr-only">You asked: </span>
        <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{turn.question}</p>
      </div>
      {turn.status === "done" && <AnswerView turn={turn} />}
      {turn.status === "error" && (
        <div role="alert"
          className="flex gap-2 rounded-2xl rounded-bl-md bg-bubble px-3.5 py-3 text-[15px] leading-snug text-fg">
          <NoticeIcon />
          <p>{turn.error}</p>
        </div>
      )}
    </div>
  );
}

export function AssistantPanel() {
  const { open, setOpen, turns, pending, ask, showSaved, clear } = useAssistant();
  const docked = useDocked();
  const modal = useAssistantModal();
  const { persona, setPersona } = usePersona();
  const { sessionKey } = useDashboard();
  const examples = useAiExamples(sessionKey, persona);
  const context = useContextLine();
  const [draft, setDraft] = useState("");

  const panel = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const boxId = useId();
  const countId = useId();

  // As a drawer or sheet it's modal: focus moves to the question box, Escape closes it, and closing hands focus
  // back to what opened it (the header button, whose id is the fallback: Safari doesn't focus a clicked button).
  useEffect(() => {
    if (!modal) return;
    const opener = document.activeElement;
    const returnTo = opener instanceof HTMLElement && opener !== document.body ? opener : null;
    box.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      (returnTo?.isConnected ? returnTo : document.getElementById(ASSISTANT_TOGGLE_ID))?.focus();
    };
  }, [modal, setOpen]);

  // Docked, the panel sticks 16 px below the top of the window, but until the page scrolls that far it starts
  // lower, under the header and the race strip. Its height is capped at the window space below its top, so a long
  // conversation never pushes the question box out of view.
  useEffect(() => {
    const element = panel.current;
    if (!docked || !element) return;
    let frame = 0;
    const fit = () => {
      frame = 0;
      const top = Math.max(element.getBoundingClientRect().top, DOCKED_GAP);
      element.style.maxHeight = `${Math.max(window.innerHeight - top - DOCKED_GAP, DOCKED_MIN_HEIGHT)}px`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };
    fit();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The race strip grows once its data arrives (the lap slider appears), moving the panel down with no scroll.
    const layout = new ResizeObserver(schedule);
    layout.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      layout.disconnect();
      element.style.maxHeight = "";
    };
  }, [docked]);

  // A new question, and again its answer when it arrives, scrolls to the top so the answer reads from the start.
  const count = turns.length;
  const newestStatus = turns.at(-1)?.status;
  useEffect(() => {
    const newest = log.current?.lastElementChild;
    if (count && scroller.current && newest instanceof HTMLElement) {
      scroller.current.scrollTop = newest.offsetTop - 12;
    }
  }, [count, newestStatus]);

  const canSend = draft.trim() !== "" && !pending && sessionKey !== undefined;
  const send = () => {
    if (!canSend) return;  // a pending answer keeps the draft for later
    ask(draft);
    setDraft("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends and Shift+Enter breaks the line; Enter that confirms an IME composition does neither.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };
  const pick = (item: ExampleItem) => {
    if (item.saved) showSaved(item);
    else ask(item.question);
    // The examples give way to the conversation; focus follows it (the box would pop a phone's keyboard).
    log.current?.focus({ preventScroll: true });
  };
  const near = draft.length > COUNT_ABOVE;

  return (
    <>
      {modal && (
        <div aria-hidden="true" onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 hidden bg-black/40 md:block" />
      )}
      <div ref={panel} id={ASSISTANT_PANEL_ID} className={PANEL} hidden={!docked && !open}
        // role="complementary" is what <aside> means; an <aside> can't take role="dialog", and swapping the tag
        // would remount the panel and lose the draft.
        role={modal ? "dialog" : "complementary"} aria-modal={modal || undefined} aria-label="Assistant">
        <div className="shrink-0 border-b border-line px-4 py-3">
          <div className="flex min-h-10 items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold leading-snug">
              <Sparkle className="size-4 text-accent-ink" />
              Race assistant
            </h2>
            {!docked && (
              <div className="flex items-center gap-1">
                {/* Open as a drawer or sheet, the panel covers the race strip's badge, so it carries its own. Docked,
                    the strip (and its badge) stays beside it, and a second copy would only repeat it. */}
                {modal && <HistoricalReplayBadge />}
                <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}
                  className={`${ROUND_BUTTON} -mr-2`}>
                  <CloseIcon />
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
            <span className="font-medium text-fg">{`Answering as: ${PERSONA_LABELS[persona]}`}</span>
            <button type="button" aria-label={`Switch to ${PERSONA_LABELS[other(persona)]}`}
              onClick={() => setPersona(other(persona))} className={TEXT_BUTTON}>
              Switch
            </button>
          </div>
          {context && <p className="text-[13px] leading-snug text-muted">{`Asking about: ${context}`}</p>}
        </div>

        <div ref={scroller} className="relative min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 py-4">
          {count === 0 && <Examples query={examples} onPick={pick} />}
          <div ref={log} role="log" aria-label="Conversation" tabIndex={-1} className="space-y-5 focus:outline-none">
            {turns.map((turn) => <TurnView key={turn.id} turn={turn} />)}
          </div>
          {/* Always in the page, so screen readers hear the change. */}
          <div aria-live="polite">
            {pending && (
              <p className="mt-3 flex items-center gap-2 text-[13px] text-muted">
                <span aria-hidden="true"
                  className="size-2 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
                {THINKING}
              </p>
            )}
          </div>
        </div>

        <form className="shrink-0 border-t border-line px-4 pb-4 pt-3"
          onSubmit={(event) => { event.preventDefault(); send(); }}>
          <label htmlFor={boxId} className="sr-only">Ask about this race</label>
          <div className="rounded-2xl border border-line bg-bg focus-within:ring-2 focus-within:ring-accent">
            <textarea ref={box} id={boxId} rows={2} maxLength={MAX_CHARS} value={draft}
              placeholder="Ask about this race…" aria-describedby={near ? countId : undefined}
              onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown}
              className={BOX} />
            <div className="flex items-center justify-end gap-3 px-2 pb-2">
              {near && (
                <span id={countId} className="tabular text-[12px] text-muted">{`${draft.length}/${MAX_CHARS}`}</span>
              )}
              <button type="submit" disabled={!canSend} className={SEND}>Send</button>
            </div>
          </div>
          <div className="mt-2 flex items-start justify-between gap-3">
            <p className="text-[12px] leading-snug text-muted">{FREE_TIER_NOTICE}</p>
            {count > 0 && (
              <button type="button" disabled={pending} className={`${TEXT_BUTTON} -mt-2 whitespace-nowrap`}
                onClick={() => { clear(); box.current?.focus(); }}>
                Clear conversation
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
