/**
 * "Behind this answer": the pipeline that produced one answer, as a vertical stepper of six stages under a timing
 * bar. Python computes and the model explains, so each stage says what ran, how long it took and what it used.
 */
import type { ReactNode } from "react";

import type { StepName, TimelineStep } from "../../api/types";
import { formatDate } from "../../utils/format";
import { Badge } from "../ui/Badge";
import type { TraceTool, TraceView } from "./trace";
import { CARD_TITLES } from "./cardAsks";
import { formatArguments } from "./trace";

const MAX_RESULT_CHARS = 4000;
const MIN_SEGMENT = 0.5;  // % of the bar: a 2 ms check stays visible

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
/** Sub-second steps in ms ("7 ms"), the rest in seconds with one decimal. */
const duration = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : seconds(ms));
const count = (n: number): string => n.toLocaleString("en-GB");
const plural = (n: number, one: string, many = `${one}s`): string => `${count(n)} ${n === 1 ? one : many}`;

type Kind = "model" | "tools" | "quiet";
const KIND: Record<StepName, Kind> = {
  context: "quiet", model: "model", tools: "tools", grounding: "quiet", regenerate: "model", switch: "quiet",
  wait: "quiet",
};
const FILL: Record<Kind, string> = { model: "bg-accent", tools: "bg-trace-tools", quiet: "bg-muted" };

/** A step's name in the legend, and the short word the screen-reader summary uses. */
function stepNames(step: TimelineStep): { legend: string; short: string } {
  switch (step.step) {
    case "context": return { legend: "Reading context", short: "context" };
    case "model":
      return step.detail.after_tools === true
        ? { legend: "Writing answer", short: "model" } : { legend: "Choosing tools", short: "model" };
    case "tools": return { legend: "Running tools", short: "tools" };
    case "grounding": return { legend: "Checking numbers", short: "checks" };
    case "regenerate": return { legend: "Rewriting", short: "rewrite" };
    case "switch": return { legend: "Switching model", short: "switch" };
    case "wait": return { legend: "Waiting for the limit", short: "wait" };
  }
}

function TimingBar({ view }: { view: TraceView }) {
  const { timeline, runMs } = view;
  if (timeline.length === 0 || !runMs) {
    return <p className="mb-3 text-[13px] text-muted">Timing wasn't recorded for this answer</p>;
  }
  const label = `Answered in ${seconds(runMs)}: ${timeline.map((s) => `${stepNames(s).short} ${duration(s.ms)}`).join(", ")}`;
  return (
    <div className="mb-4">
      <div role="img" aria-label={label} className="relative h-3 overflow-hidden rounded-full bg-seg">
        {timeline.map((step, i) => {
          const left = Math.min((step.at_ms / runMs) * 100, 100 - MIN_SEGMENT);
          const width = Math.max((step.ms / runMs) * 100, MIN_SEGMENT);
          return (
            <span key={i} aria-hidden="true" style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }}
              className={`absolute inset-y-0 border-r-2 border-card ${FILL[KIND[step.step]]}`} />
          );
        })}
      </div>
      <p className="tabular mt-1 flex justify-between text-[12px] text-muted" aria-hidden="true">
        <span>0 s</span>
        <span>{seconds(runMs)}</span>
      </p>
      <ul className="mt-2 grid gap-x-4 gap-y-1 text-[12px] leading-snug sm:grid-cols-2">
        {timeline.map((step, i) => (
          <li key={i} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${FILL[KIND[step.step]]}`} />
            <span className="text-fg">{stepNames(step).legend}</span>
            <span className="tabular ml-auto shrink-0 whitespace-nowrap text-muted">{duration(step.ms)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const DETAILS_SUMMARY = "flex min-h-9 cursor-pointer list-none items-center rounded-md text-[12px] font-medium "
  + "text-accent-ink [&::-webkit-details-marker]:hidden hover:underline focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent";
const CODE = "mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-seg p-2.5 font-mono "
  + "text-[12px] leading-snug text-fg";

function Peek({ title, children }: { title: string; children: string }) {
  return (
    <details className="mt-1">
      <summary className={DETAILS_SUMMARY}>{title}</summary>
      <pre tabIndex={0} className={`${CODE} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}>
        {children}
      </pre>
    </details>
  );
}

function Stage({ number, title, expanded, last, children }: {
  number: number; title: string; expanded: boolean; last: boolean; children: ReactNode;
}) {
  return (
    <li className="relative flex gap-3">
      <div className="flex flex-col items-center">
        <span aria-hidden="true"
          className="tabular grid size-6 shrink-0 place-items-center rounded-full border border-line bg-card text-[12px] font-semibold text-fg">
          {number}
        </span>
        {!last && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-line" />}
      </div>
      <div className={`min-w-0 flex-1 ${last ? "" : "pb-4"}`}>
        <h4 className={`${expanded ? "text-[15px]" : "text-[13px]"} font-semibold leading-6 text-fg`}>{title}</h4>
        <div className="space-y-1 text-[13px] leading-snug text-fg">{children}</div>
      </div>
    </li>
  );
}

function dataUsedText(used: Record<string, number>): string {
  return Object.entries(used).map(([key, n]) => {
    const name = key.replace(/_/g, " ");
    return `${count(n)} ${n === 1 ? name.replace(/s$/, "") : name}`;
  }).join(" · ");
}

function resultText(result: Record<string, unknown>): string {
  const json = JSON.stringify(result, null, 2) ?? "";
  return json.length > MAX_RESULT_CHARS ? `${json.slice(0, MAX_RESULT_CHARS)}…` : json;
}

function RunTool({ tool }: { tool: TraceTool }) {
  return (
    <li className="rounded-lg border border-line px-2.5 py-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{tool.label}</span>
        <span className="tabular shrink-0 text-[12px] text-muted">{`${count(tool.durationMs)} ms`}</span>
      </div>
      {Object.keys(tool.dataUsed).length > 0 && (
        <p className="tabular text-[12px] text-muted">{dataUsedText(tool.dataUsed)}</p>
      )}
      {tool.isError && <p className="text-[12px] text-fg">{`Error: ${tool.error ?? "the tool did not run"}`}</p>}
    </li>
  );
}

export function BehindThisAnswer({ view, expanded = false }: { view: TraceView; expanded?: boolean }) {
  const seen = view.tools.filter((tool) => tool.result);
  const checkNote = view.verified
    ? (view.checked
      ? (view.checked === 1
        ? "The one number was found in the data the tools and the race context provided"
        : `All ${count(view.checked)} numbers were found in the data the tools and the race context provided`)
      : "No numbers to check")
    : null;
  const toolSteps = view.timeline.filter((step) => step.step === "tools").length;
  const picked = plural(view.tools.length, "tool");
  const pickedText = toolSteps === 0 ? `Gemini picked ${picked}`
    : toolSteps === 1 ? `Gemini picked ${picked} in one step` : `Gemini picked ${picked} over ${count(toolSteps)} steps`;
  const question = [
    view.followUps > 0 ? `Follow-up to ${plural(view.followUps, "earlier answer")}` : null,
    view.card ? `Asked from the ${CARD_TITLES[view.card]} card` : null,
  ].filter(Boolean);
  const tokens = view.inputTokens !== null && view.outputTokens !== null
    ? `${count(view.inputTokens)} tokens in · ${count(view.outputTokens)} out` : null;

  return (
    <div className={expanded ? "text-[15px]" : ""}>
      <TimingBar view={view} />
      <ol aria-label="Pipeline stages">
        <Stage number={1} title="Question and context" expanded={expanded} last={false}>
          {question.map((line) => <p key={line}>{line}</p>)}
          <details>
            <summary className={DETAILS_SUMMARY}>What the model was told</summary>
            {view.context
              ? <pre tabIndex={0} className={`${CODE} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}>{view.context}</pre>
              : <p className="text-muted">Not recorded for this answer</p>}
          </details>
        </Stage>
        <Stage number={2} title="Tools chosen" expanded={expanded} last={false}>
          <p>
            {view.tools.length
              ? pickedText
              : "No tools: answered from the session context"}
          </p>
          {view.tools.length > 0 && (
            <ul className="space-y-0.5">
              {view.tools.map((tool, i) => (
                <li key={i}>
                  <span className="font-medium">{tool.label}</span>
                  {formatArguments(tool.arguments) && (
                    <span className="text-muted">{` · ${formatArguments(tool.arguments)}`}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Stage>
        <Stage number={3} title="Tools run" expanded={expanded} last={false}>
          <p>{view.tools.length > 0 ? "Python analytics on the race database" : "No tools were run"}</p>
          {view.tools.length > 0 && (
            <ul className="space-y-1.5">{view.tools.map((tool, i) => <RunTool key={i} tool={tool} />)}</ul>
          )}
          {seen.length > 0 && (
            <Peek title="Data the model saw">
              {seen.map((tool) => `${tool.label}\n${resultText(tool.result!)}`).join("\n\n")}
            </Peek>
          )}
        </Stage>
        <Stage number={4} title="Answer written" expanded={expanded} last={false}>
          {(view.model || view.fallback) && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {view.model && <span className="font-medium">{view.model}</span>}
              {view.fallback && <Badge tone="derived">fallback model</Badge>}
            </p>
          )}
          {view.modelCalls !== null && <p className="tabular">{plural(view.modelCalls, "model call")}</p>}
          {tokens && <p className="tabular text-muted">{tokens}</p>}
        </Stage>
        <Stage number={5} title="Numbers checked" expanded={expanded} last={false}>
          {checkNote ? <p>{checkNote}</p> : view.unverified.length > 0
            ? <p><Badge tone="approximate">{`Not found in the data: ${view.unverified.join(", ")}`}</Badge></p>
            : <p><Badge tone="neutral">Numbers weren't checked for this answer</Badge></p>}
          {view.regenerated && <p>Rewritten once to drop unchecked numbers</p>}
        </Stage>
        <Stage number={6} title="Cached and logged" expanded={expanded} last>
          {view.source === "live" && (
            <p>
              {view.hasAnswer && view.verified
                ? "Logged. The same question is answered from the cache for 7 days"
                : "Logged. Answers with unchecked numbers aren't cached"}
            </p>
          )}
          {view.source === "cache" && (
            <p className="tabular">
              {`Served from the answer cache in ${count(view.latencyMs ?? 0)} ms; first answered ${formatDate(view.answeredAt)}`}
            </p>
          )}
          {view.source === "saved" && <p>{`Saved example answer from ${formatDate(view.answeredAt)}`}</p>}
        </Stage>
      </ol>
    </div>
  );
}
