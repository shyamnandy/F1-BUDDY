/**
 * The assistant panel (spec §11, §13 "AI Race Engineer"): docked beside the cards from xl; below that, a drawer
 * from the right (md) or a full-screen sheet (phones), opened from the header and modal while open. Top to bottom:
 * the persona it answers as, what it's asked about, then the conversation (with the persona's example questions
 * until the first question) and the question box. The full page (/assistant) holds the same two pieces.
 */
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";

import {
  ASSISTANT_PANEL_ID, ASSISTANT_TOGGLE_ID, useAssistant, useAssistantModal, useDocked,
} from "../../state/assistant";
import { HistoricalReplayBadge } from "../ui/HistoricalReplayBadge";
import { Sparkle } from "./AskAboutThis";
import { Composer } from "./Composer";
import { Conversation } from "./Conversation";
import { Framing } from "./Framing";
import { ROUND_BUTTON } from "./styles";

const DOCKED_GAP = 16;  // px between the docked panel and the window's edges (xl:top-4)
const DOCKED_MIN_HEIGHT = 360;  // px: on a very short window the panel may run past the fold rather than shrink

// One element in every layout, so the scroll position and focus survive a resize across xl.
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

const CloseIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" className="size-[18px]">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const ExpandIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className="size-[18px]">
    <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
  </svg>
);

export function AssistantPanel() {
  const { open, setOpen } = useAssistant();
  const docked = useDocked();
  const modal = useAssistantModal();
  const { search } = useLocation();

  const panel = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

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

  return (
    <>
      {modal && (
        <div aria-hidden="true" onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 hidden bg-black/40 md:block" />
      )}
      <div ref={panel} id={ASSISTANT_PANEL_ID} className={PANEL} hidden={!docked && !open}
        // role="complementary" is what <aside> means; an <aside> can't take role="dialog", and swapping the tag
        // would remount the panel and lose its scroll position and focus.
        role={modal ? "dialog" : "complementary"} aria-modal={modal || undefined} aria-label="Assistant">
        <div className="shrink-0 border-b border-line px-4 py-3">
          <div className="flex min-h-10 items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold leading-snug">
              <Sparkle className="size-4 text-accent-ink" />
              Race assistant
            </h2>
            <div className="-mr-2 flex items-center gap-1">
              {/* Open as a drawer or sheet, the panel covers the race strip's badge, so it carries its own. Docked,
                  the strip (and its badge) stays beside it, and a second copy would only repeat it. */}
              {modal && <HistoricalReplayBadge />}
              <Link to={{ pathname: "/assistant", search }} aria-label="Open the assistant full page"
                title="Open the full page" onClick={() => setOpen(false)} className={ROUND_BUTTON}>
                <ExpandIcon />
              </Link>
              {!docked && (
                <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}
                  className={ROUND_BUTTON}>
                  <CloseIcon />
                </button>
              )}
            </div>
          </div>
          <Framing />
        </div>
        <Conversation />
        <Composer boxRef={box} />
      </div>
    </>
  );
}
