/**
 * The conversation (spec §11.6, §13): a hint until the first question (the suggestions live in the question box), then each turn with
 * its answer (or live progress, or the error). Shared by the docked panel and the full page. A new question, and its
 * answer when it arrives, scroll to the top of that turn so the answer reads from the start.
 */
import { useEffect, useRef } from "react";

import { useAssistant, type Turn } from "../../state/assistant";
import { F1Logo } from "../layout/F1Logo";
import { AnswerView } from "./AnswerView";
import { currentStep, LiveProgress } from "./LiveProgress";

const NoticeIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-amber" fill="currentColor">
    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm-.75 3h1.5v4.5h-1.5V4.5Zm0 6h1.5V12h-1.5v-1.5Z" />
  </svg>
);

function TurnView({ turn, selected, onInspect }: { turn: Turn; selected: boolean; onInspect?: () => void }) {
  return (
    <div className="space-y-2">
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-accent to-accent-fill px-3.5 py-2 text-on-accent shadow-[0_6px_18px_-8px_var(--accent),inset_0_1px_0_rgba(255,255,255,.25)]">
        <span className="sr-only">You asked: </span>
        <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{turn.question}</p>
      </div>
      {turn.status === "pending" && <LiveProgress turn={turn} />}
      {turn.status === "done" && (
        <div data-turn={turn.id} className={`rounded-2xl rounded-bl-md ${selected ? "ring-2 ring-accent" : ""}`}>
          <AnswerView turn={turn} onInspect={onInspect} />
        </div>
      )}
      {turn.status === "error" && (
        <div role="alert"
          className="flex gap-2 glass-bubble rounded-2xl rounded-bl-md px-3.5 py-3 text-[15px] leading-snug text-fg">
          <NoticeIcon />
          <p>{turn.error}</p>
        </div>
      )}
    </div>
  );
}

interface ConversationProps {
  /** With it, each answer's "Behind this answer" opens an inspector beside the page instead of folding inline. */
  onInspect?: (turnId: string) => void;
  selectedId?: string;
  /** The scrolling box's own classes: the panel fills its column, the page caps the height. */
  className?: string;
}

export function Conversation({
  onInspect, selectedId, className = "relative min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 py-4",
}: ConversationProps) {
  const { turns } = useAssistant();
  const scroller = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const count = turns.length;
  const newestStatus = turns.at(-1)?.status;
  useEffect(() => {
    const newest = log.current?.lastElementChild;
    if (count && scroller.current && newest instanceof HTMLElement) {
      scroller.current.scrollTop = newest.offsetTop - 12;
    }
  }, [count, newestStatus]);

  // One region that stays mounted, so even the first step is announced (a region that mounts with its text isn't).
  const pendingTurn = turns.find((turn) => turn.status === "pending");

  return (
    <div ref={scroller} className={className}>
      <p aria-live="polite" className="sr-only">{pendingTurn ? currentStep(pendingTurn) : ""}</p>
      {count === 0 && (
        // The car sits in the middle of the empty conversation, nearly the width of the panel.
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-5 px-5 text-center">
          <F1Logo className="w-[92%] max-w-sm" sizes="384px" />
          <p className="max-w-[16rem] text-[14px] leading-snug text-muted">
            Ask anything about this race, or tap the sparkle for ideas.
          </p>
        </div>
      )}
      <div ref={log} role="log" aria-label="Conversation" tabIndex={-1} className="space-y-5 focus:outline-none">
        {turns.map((turn) => (
          <TurnView key={turn.id} turn={turn} selected={turn.id === selectedId}
            onInspect={onInspect ? () => onInspect(turn.id) : undefined} />
        ))}
      </div>
    </div>
  );
}
