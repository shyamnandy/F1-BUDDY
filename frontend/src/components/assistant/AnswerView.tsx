/**
 * One answer in the conversation (spec §11.6, §11.8): the answer, or the reason there isn't one; badges for whether
 * its numbers were checked against the data and for saved or cached answers; the persona it was asked as and the
 * model that answered; then the evidence it rests on and its limitations, folded away until asked for.
 */
import type { ReactNode } from "react";

import type { AiAnswer, Persona } from "../../api/types";
import type { Turn } from "../../state/assistant";
import { formatDate } from "../../utils/format";
import { Badge } from "../ui/Badge";
import { Markdown } from "./Markdown";

export const PERSONA_LABELS: Record<Persona, string> = { fan: "Fan", engineer: "Race Engineer" };

const TOOL_LABELS: Record<string, string> = {
  get_race_result: "Race result",
  get_running_order: "Running order",
  get_race_control: "Race control",
  get_lap_times: "Lap times",
  compare_drivers: "Driver comparison",
};

/** A tool's name in plain words: "get_race_result" -> "Race result"; others just lose their underscores. */
export const toolLabel = (name: string): string => TOOL_LABELS[name] ?? name.replace(/_/g, " ");

/** The tools whose data the answer used (a call that errored supplied none), each with its source when known. */
function evidenceOf(answer: AiAnswer): { name: string; source?: string }[] {
  const names = [...new Set(answer.tool_calls.filter((call) => !call.is_error).map((call) => call.name))];
  return names.map((name) => {
    const source = answer.evidence.find((entry) => entry.tool === name)?.source;
    return { name, source: typeof source === "string" ? source : undefined };
  });
}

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

export function AnswerView({ turn }: { turn: Turn }) {
  const { answer, saved } = turn;
  const markdown = answer ? answer.answer_markdown : saved?.answer_markdown ?? null;
  const model = answer ? answer.model : saved?.model ?? null;
  const limitations = answer?.limitations ?? saved?.limitations ?? [];
  const evidence = answer ? evidenceOf(answer) : [];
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
    <div className="rounded-2xl rounded-bl-md bg-bubble px-3.5 py-3 text-[15px] leading-relaxed text-fg">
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
      {(evidence.length > 0 || limitations.length > 0) && (
        <div className="mt-2 border-t border-line pt-1">
          {evidence.length > 0 && (
            <Fold title="Evidence">
              {evidence.map(({ name, source }) => (
                <li key={name}>
                  <span className="font-medium">{toolLabel(name)}</span>
                  {source && <span className="text-muted">{` · ${source}`}</span>}
                </li>
              ))}
            </Fold>
          )}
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
