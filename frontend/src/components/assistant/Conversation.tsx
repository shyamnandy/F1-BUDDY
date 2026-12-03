/**
 * The conversation (spec §11.6, §13): the persona's example questions until the first question, then each turn with
 * its answer (or live progress, or the error). Shared by the docked panel and the full page. A new question, and its
 * answer when it arrives, scroll to the top of that turn so the answer reads from the start. Saved answers know the
 * whole race, so Live mode (spec §7.4) hides them: an example is then asked afresh, as of the lap on screen.
 */
import { useEffect, useId, useRef } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

import type { AiExamples, ExampleItem } from "../../api/types";
import { useAiExamples } from "../../hooks/queries";
import { useAssistant, type Turn } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { usePersona } from "../../state/preferences";
import { useView } from "../../state/view";
import { Badge } from "../ui/Badge";
import { Skeleton } from "../ui/Skeleton";
import { AnswerView } from "./AnswerView";
import { currentStep, LiveProgress } from "./LiveProgress";
import { RING } from "./styles";

const EXAMPLE = "block w-full rounded-xl border border-line bg-card px-3 py-2.5 text-left transition "
  + `hover:bg-bubble active:scale-[0.99] ${RING}`;

const NoticeIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-amber" fill="currentColor">
    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm-.75 3h1.5v4.5h-1.5V4.5Zm0 6h1.5V12h-1.5v-1.5Z" />
  </svg>
);

interface ExamplesProps {
  query: UseQueryResult<AiExamples>;
  /** False in Live mode: no "Saved answer" badges. */
  withSaved: boolean;
  onPick(item: ExampleItem): void;
}

function Examples({ query, withSaved, onPick }: ExamplesProps) {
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
                {withSaved && item.saved && <Badge tone="derived">Saved answer</Badge>}
              </span>
              <span className="mt-0.5 block text-[15px] leading-snug text-fg">{item.question}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TurnView({ turn, selected, onInspect }: { turn: Turn; selected: boolean; onInspect?: () => void }) {
  return (
    <div className="space-y-2">
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent-fill px-3.5 py-2 text-white">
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
          className="flex gap-2 rounded-2xl rounded-bl-md bg-bubble px-3.5 py-3 text-[15px] leading-snug text-fg">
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
  const { turns, ask, showSaved } = useAssistant();
  const { persona } = usePersona();
  const { sessionKey } = useDashboard();
  const examples = useAiExamples(sessionKey, persona);
  const { cutoff, pending: lapUnknown } = useView();
  const withSaved = cutoff === undefined && !lapUnknown;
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

  const pick = (item: ExampleItem) => {
    if (item.saved && withSaved) showSaved(item);
    else ask(item.question, { standalone: true });
    // The examples give way to the conversation; focus follows it (the box would pop a phone's keyboard).
    log.current?.focus({ preventScroll: true });
  };

  return (
    <div ref={scroller} className={className}>
      <p aria-live="polite" className="sr-only">{pendingTurn ? currentStep(pendingTurn) : ""}</p>
      {count === 0 && <Examples query={examples} withSaved={withSaved} onPick={pick} />}
      <div ref={log} role="log" aria-label="Conversation" tabIndex={-1} className="space-y-5 focus:outline-none">
        {turns.map((turn) => (
          <TurnView key={turn.id} turn={turn} selected={turn.id === selectedId}
            onInspect={onInspect ? () => onInspect(turn.id) : undefined} />
        ))}
      </div>
    </div>
  );
}
