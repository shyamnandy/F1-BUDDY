/**
 * One answer in the conversation (spec §11.6, §11.8): the answer, or the reason there isn't one; badges for whether
 * its numbers were checked against the data and for saved or cached answers; the persona it was asked as and the
 * model that answered; then how it was made ("Behind this answer") and its limitations, folded away until asked for.
 */
import type { ReactNode } from "react";

import type { Turn } from "../../state/assistant";
import { formatDate } from "../../utils/format";
import { Badge } from "../ui/Badge";
import { BehindThisAnswer } from "./BehindThisAnswer";
import { PERSONA_LABELS } from "./labels";
import { Markdown } from "./Markdown";
import { traceView } from "./trace";

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"
    strokeLinejoin="round" className="size-3.5 shrink-0 text-muted transition-transform group-open:rotate-90">
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
);

const SUMMARY = "flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-md text-[13px] font-medium "
  + "text-fg [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-2 "
  + "focus-visible:ring-accent";

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className={SUMMARY}>
        <Chevron />
        {title}
      </summary>
      <ul className="list-disc space-y-1 pb-1.5 pl-9 text-[13px] leading-snug">{children}</ul>
    </details>
  );
}

function PlainFold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className={SUMMARY}>
        <Chevron />
        {title}
      </summary>
      <div className="pb-2 pl-5 pt-1">{children}</div>
    </details>
  );
}

export function AnswerView({ turn, onInspect }: { turn: Turn; onInspect?: () => void }) {
  const { answer, saved } = turn;
  const markdown = answer ? answer.answer_markdown : saved?.answer_markdown ?? null;
  const model = answer ? answer.model : saved?.model ?? null;
  const limitations = answer?.limitations ?? saved?.limitations ?? [];
  const view = traceView(turn);
  const unchecked = answer?.grounding.unverified_numbers ?? [];

  let grounding = null;
  // Only an answer has numbers to check; a message (quota, a blocked reply) has none.
  if (answer && markdown !== null) {
    if (answer.grounding.verified) grounding = <Badge tone="official">Numbers checked against the data</Badge>;
    else if (unchecked.length) {
      grounding = <Badge tone="approximate">{`Some numbers couldn't be checked: ${unchecked.join(", ")}`}</Badge>;
    }
  }

  return (
    <div className="glass-bubble rounded-2xl rounded-bl-md px-3.5 py-3 text-[15px] leading-relaxed text-fg">
      {markdown !== null
        ? <Markdown text={markdown} />
        : <p>{answer?.message ?? "No answer came back for this question."}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5 empty:hidden">
        {grounding}
        {saved && <Badge tone="derived">{`Saved answer · ${formatDate(saved.answered_at)}`}</Badge>}
        {answer?.cached && (
          <Badge tone="derived" title={answer.cached_at ? `Answered ${formatDate(answer.cached_at)}` : undefined}>
            From the answer cache
          </Badge>
        )}
        {answer?.fallback_used && <Badge tone="derived">Answered by the fallback model</Badge>}
      </div>
      <p className="mt-2 text-[12px] text-muted">
        {`as ${PERSONA_LABELS[turn.persona]}${model ? ` · ${model}` : ""}`}
      </p>
      {(view || limitations.length > 0) && (
        <div className="mt-2 border-t border-line pt-1">
          {view && (onInspect
            ? (
              <button type="button" onClick={onInspect} className={`${SUMMARY} w-full`}>
                <Chevron />
                Behind this answer
              </button>
            )
            : <PlainFold title="Behind this answer"><BehindThisAnswer view={view} /></PlainFold>)}
          {limitations.length > 0 && (
            <Fold title="Limitations">
              {limitations.map((text) => <li key={text}>{text}</li>)}
            </Fold>
          )}
        </div>
      )}
    </div>
  );
}
