/**
 * The assistant panel (spec §11, §13 "AI Race Engineer"; §7.1 of the live demo redesign): docked from xl as the
 * shell's right-hand column, the full height of the window with its own scroll; below that, a drawer
 * from the right (md) or a full-screen sheet (phones), opened from the header and modal while open. Top to bottom:
 * the persona it answers as, what it's asked about, then the conversation (with the persona's example questions
 * until the first question) and the question box. The full page (/assistant) holds the same two pieces.
 */
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";

import {
  ASSISTANT_PANEL_ID, ASSISTANT_TOGGLE_ID, useAssistant, useAssistantModal, useDocked,
} from "../../state/assistant";
import { F1Logo } from "../layout/F1Logo";
import { HistoricalReplayBadge } from "../ui/HistoricalReplayBadge";
import { Composer } from "./Composer";
import { Conversation } from "./Conversation";
import { Framing } from "./Framing";
import { ROUND_BUTTON } from "./styles";

// The header band's buttons: light on espresso.
const BAND_BUTTON = ROUND_BUTTON.replace("text-fg", "text-contrast-fg").replace("hover:bg-seg", "hover:bg-white/10");

// One element in every layout, so the scroll position and focus survive a resize across xl.
const PANEL = [
  // Phones: a full-screen sheet.
  "fixed inset-0 z-50 flex flex-col bg-card text-fg",
  // md: a 420 px drawer on the right, over the dimmed page.
  "md:left-auto md:w-[420px] md:border-l md:border-card-line md:shadow-2xl",
  // xl: the shell's right-hand column, the window's full height and sticky while the cards scroll; the conversation
  // scrolls inside it and the question box stays at the bottom.
  "xl:sticky xl:inset-auto xl:top-16 xl:z-auto xl:h-[calc(100dvh-4rem)] xl:w-auto xl:self-start xl:border-l xl:border-line",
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

  return (
    <>
      {modal && (
        <div aria-hidden="true" onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 hidden bg-black/40 md:block" />
      )}
      <div id={ASSISTANT_PANEL_ID} className={PANEL} hidden={!docked && !open}
        // role="complementary" is what <aside> means; an <aside> can't take role="dialog", and swapping the tag
        // would remount the panel and lose its scroll position and focus.
        role={modal ? "dialog" : "complementary"} aria-modal={modal || undefined} aria-label="Assistant">
        <div className="shrink-0 pb-1">
          {/* The espresso band: the chrome car was rendered for a dark surface, so it sits here as it is. */}
          <div className="flex min-h-14 items-center justify-between gap-2 bg-linear-to-b from-contrast-bg to-contrast-bg-2 px-4 py-2 text-contrast-fg">
            <h2 className="flex items-center gap-2.5 text-[16px] font-medium leading-snug tracking-tight">
              <F1Logo className="w-11" sizes="44px" />
              Race assistant
            </h2>
            <div className="-mr-2 flex items-center gap-1">
              {/* Open as a drawer or sheet, the panel covers the race strip's badge, so it carries its own. Docked,
                  the strip (and its badge) stays beside it, and a second copy would only repeat it. */}
              {modal && <HistoricalReplayBadge />}
              <Link to={{ pathname: "/assistant", search }} aria-label="Open the assistant full page"
                title="Open the full page" onClick={() => setOpen(false)} className={BAND_BUTTON}>
                <ExpandIcon />
              </Link>
              {!docked && (
                <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}
                  className={BAND_BUTTON}>
                  <CloseIcon />
                </button>
              )}
            </div>
          </div>
          <div className="px-4"><Framing /></div>
        </div>
        <Conversation />
        <Composer boxRef={box} />
      </div>
    </>
  );
}
