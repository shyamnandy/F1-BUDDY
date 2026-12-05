/**
 * The question box (spec §11, §11.8): the text area and Send, the follow-up line, the free-tier notice and "Clear
 * conversation". Shared by the docked panel and the full page. Enter sends, Shift+Enter breaks the line, and the
 * Enter that confirms an IME composition does neither.
 */
import { useId, useRef, type KeyboardEvent, type Ref } from "react";

import { ASSISTANT_BOX_ID, useAssistant, useAssistantDraft } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { Suggestions } from "./Suggestions";
import { RING, TEXT_BUTTON } from "./styles";

const MAX_CHARS = 500;
const COUNT_ABOVE = 400;
const BOX = "block max-h-40 min-h-11 w-full resize-none bg-transparent px-3.5 pt-2.5 text-[15px] leading-snug "
  + "text-fg field-sizing-content placeholder:text-muted focus:outline-none";
const SEND = "grid size-9 place-items-center rounded-full bg-accent text-on-accent "
  + "shadow-[0_6px_16px_-6px_var(--accent)] transition active:scale-[0.95] disabled:cursor-not-allowed "
  + `disabled:opacity-35 disabled:shadow-none disabled:active:scale-100 ${RING}`;

interface ComposerProps {
  /** The text area, for a caller that moves focus into it (the panel does when it opens as a drawer). */
  boxRef?: Ref<HTMLTextAreaElement>;
  className?: string;
}

export function Composer({ boxRef, className = "shrink-0 px-4 pb-4 pt-2" }: ComposerProps) {
  const { turns, pending, ask, clear, followUp, newTopic } = useAssistant();
  const { draft, setDraft } = useAssistantDraft();
  const { sessionKey } = useDashboard();
  const own = useRef<HTMLTextAreaElement | null>(null);
  const boxId = ASSISTANT_BOX_ID;
  const countId = useId();

  const setBox = (element: HTMLTextAreaElement | null) => {
    own.current = element;
    if (typeof boxRef === "function") boxRef(element);
    else if (boxRef) boxRef.current = element;
  };

  const canSend = draft.trim() !== "" && !pending && sessionKey !== undefined;
  const send = () => {
    if (!canSend) return;  // a pending answer keeps the draft for later
    ask(draft);
    setDraft("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };
  const near = draft.length > COUNT_ABOVE;

  return (
    <form className={className} onSubmit={(event) => { event.preventDefault(); send(); }}>
      {followUp.count > 0 && (
        <p className="mb-2 flex flex-wrap items-center gap-x-1 text-[13px] leading-snug text-muted">
          {`Follow-up: sends your last ${followUp.count} ${followUp.count === 1 ? "answer" : "answers"} as context`}
          <button type="button" onClick={newTopic} className={`${TEXT_BUTTON} -my-1`}>New topic</button>
        </p>
      )}
      <label htmlFor={boxId} className="sr-only">Ask about this race</label>
      <div className="rounded-2xl border border-line bg-card transition-shadow focus-within:border-accent focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_22%,transparent)]">
        <textarea ref={setBox} id={boxId} rows={2} maxLength={MAX_CHARS} value={draft}
          placeholder="Ask about this race…" aria-describedby={near ? countId : undefined}
          onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} className={BOX} />
        <div className="flex items-center justify-between gap-3 px-2 pb-2">
          <Suggestions />
          <div className="flex items-center gap-3">
          {near && (
            <span id={countId} className="tabular text-[12px] text-muted">{`${draft.length}/${MAX_CHARS}`}</span>
          )}
          <button type="submit" disabled={!canSend} aria-label="Send" title="Send" className={SEND}>
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2}
                strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" /></svg>
            </button>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-start justify-end gap-3 empty:hidden">
        {turns.length > 0 && (
          <button type="button" className={`${TEXT_BUTTON} -mt-2 whitespace-nowrap`}
            onClick={() => { clear(); own.current?.focus(); }}>
            Clear conversation
          </button>
        )}
      </div>
    </form>
  );
}
