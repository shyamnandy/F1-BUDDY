/**
 * The suggestions button and its popover: a small sparkle beside Send opens a list of at most six
 * example questions (the persona's, from the API). Picking one asks it and closes the list; a click outside or
 * Escape closes it too. In Full-race mode a question with a saved answer shows it; in Live mode it is asked afresh
 * as of the lap on screen (saved answers know the whole race).
 */
import { useEffect, useId, useRef, useState } from "react";

import type { ExampleItem } from "../../api/types";
import { useAiExamples } from "../../hooks/queries";
import { useAssistant } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { usePersona } from "../../state/preferences";
import { useView } from "../../state/view";
import { Badge } from "../ui/Badge";
import { Sparkle } from "./AskAboutThis";
import { RING } from "./styles";

export const MAX_SUGGESTIONS = 6;

const TRIGGER = "inline-flex size-9 items-center justify-center rounded-full text-muted transition-colors "
  + `hover:bg-seg hover:text-fg aria-expanded:bg-seg aria-expanded:text-accent-ink ${RING}`;

export function Suggestions({ onPicked }: { onPicked?(): void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const popId = useId();
  const { ask, showSaved } = useAssistant();
  const { persona } = usePersona();
  const { sessionKey } = useDashboard();
  const { cutoff, pending: lapUnknown } = useView();
  const examples = useAiExamples(sessionKey, persona);
  const withSaved = cutoff === undefined && !lapUnknown;
  const items = (examples.data?.items ?? []).slice(0, MAX_SUGGESTIONS);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        root.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const pick = (item: ExampleItem) => {
    setOpen(false);
    if (item.saved && withSaved) showSaved(item);
    else ask(item.question, { standalone: true });
    onPicked?.();
  };

  return (
    <div ref={root} className="relative">
      <button type="button" aria-label="Suggested questions" title="Suggested questions" aria-haspopup="true"
        aria-expanded={open} aria-controls={open ? popId : undefined} onClick={() => setOpen((v) => !v)}
        className={TRIGGER}>
        <Sparkle className="size-[18px]" />
      </button>
      {open && (
        <div id={popId} role="group" aria-label="Suggested questions"
          className="absolute bottom-full border border-line bg-card shadow-[0_24px_48px_-20px_rgba(58,42,32,.35)] left-0 z-30 mb-2 w-[min(340px,calc(100vw-2rem))] origin-bottom-left rounded-2xl p-1.5 transition duration-150 ease-out starting:translate-y-1 starting:scale-[0.97] starting:opacity-0">
          {examples.isLoading && <p className="px-3 py-2 text-[13px] text-muted">Loading suggestions…</p>}
          {examples.isError && (
            <p className="px-3 py-2 text-[13px] text-muted">Suggestions aren't available right now. You can still ask your own.</p>
          )}
          {!examples.isLoading && !examples.isError && items.length === 0 && (
            <p className="px-3 py-2 text-[13px] text-muted">No suggestions for this race yet.</p>
          )}
          <ul className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain">
            {items.map((item) => (
              <li key={item.question}>
                <button type="button" onClick={() => pick(item)}
                  className={`block w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-seg ${RING}`}>
                  <span className="flex min-h-4 items-center justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-muted">{item.segment}</span>
                    {withSaved && item.saved && <Badge tone="derived">Saved answer</Badge>}
                  </span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-fg">{item.question}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
