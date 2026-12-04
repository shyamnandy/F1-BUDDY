/** The steps of the answer being made, as they stream in, with the seconds waited so far. */
import { useEffect, useState } from "react";

import type { Turn } from "../../state/assistant";
import { stepLabel } from "./labels";

const elapsed = (since: number): number => Math.max(0, Math.floor((Date.now() - since) / 1000));

const Check = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 text-green">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const Dot = () => (
  <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center">
    <span className="size-2 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
  </span>
);

const SENDING = "Sending your question…";

/** What the pipeline is doing now: the newest step, or that the question is on its way. */
export const currentStep = (turn: Turn): string => {
  const last = turn.steps.at(-1);
  return last ? stepLabel(last) : SENDING;
};

export function LiveProgress({ turn }: { turn: Turn }) {
  const [seconds, setSeconds] = useState(() => elapsed(turn.startedAt));
  useEffect(() => {
    const timer = setInterval(() => setSeconds(elapsed(turn.startedAt)), 1000);
    return () => clearInterval(timer);
  }, [turn.startedAt]);

  const labels = turn.steps.map(stepLabel);
  return (
    <div className="mt-3 glass-bubble rounded-2xl rounded-bl-md px-3.5 py-3 text-[13px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-fg">Working on it</span>
        <span className="tabular text-muted">{`${seconds} s`}</span>
      </div>
      {/* The current step is announced by the conversation's always-mounted live region. */}
      <ol className="mt-2 space-y-1.5">
        {labels.map((label, i) => (
          <li key={i} className={`flex items-center gap-2 ${i === labels.length - 1 ? "text-fg" : "text-muted"}`}>
            {i === labels.length - 1 ? <Dot /> : <Check />}
            {label}
          </li>
        ))}
        {labels.length === 0 && (
          <li className="flex items-center gap-2 text-fg"><Dot />{SENDING}</li>
        )}
      </ol>
    </div>
  );
}
