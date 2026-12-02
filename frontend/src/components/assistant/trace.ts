/** One answer's pipeline, normalised from a live answer or a saved one, for "Behind this answer". */
import type { CardId, TimelineStep } from "../../api/types";
import type { Turn } from "../../state/assistant";
import { toolLabel } from "./labels";

export interface TraceTool {
  name: string;
  label: string;
  arguments: Record<string, unknown>;
  durationMs: number;
  isError: boolean;
  error?: string;
  dataUsed: Record<string, number>;
  result?: Record<string, unknown>;  // live answers only
}

export interface TraceView {
  tools: TraceTool[];
  checked: number | null;
  unverified: string[];
  verified: boolean;
  hasAnswer: boolean;
  regenerated: boolean;
  model: string | null;
  fallback: boolean;
  modelCalls: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  timeline: TimelineStep[];
  runMs: number | null;
  context: string | null;
  followUps: number;
  card: CardId | null;
  source: "live" | "cache" | "saved";
  answeredAt: string | null;
  latencyMs: number | null;
}

const num = (value: unknown): number | null => (typeof value === "number" ? value : null);

export function traceView(turn: Turn): TraceView | null {
  const { answer, saved } = turn;
  const origin = answer ?? saved;
  if (!origin) return null;
  const trace = origin.trace;
  const tools: TraceTool[] = answer
    ? answer.tool_calls.map((call) => {
      const data = call.result.data_used;
      const dataUsed = typeof data === "object" && data !== null ? data as Record<string, number> : {};
      const error = call.is_error && typeof call.result.message === "string" ? call.result.message : undefined;
      return {
        name: call.name, label: toolLabel(call.name), arguments: call.arguments, durationMs: call.duration_ms,
        isError: call.is_error, error, dataUsed, result: call.result,
      };
    })
    : (saved?.tool_calls ?? []).map((call) => ({
      name: call.name, label: toolLabel(call.name), arguments: call.arguments, durationMs: call.duration_ms,
      isError: call.is_error, error: call.error ?? undefined, dataUsed: call.data_used,
    }));
  if (tools.length === 0 && !trace && origin.grounding.checked == null && origin.grounding.unverified_numbers.length === 0) {
    return null;
  }
  const timeline = trace?.timeline ?? [];
  const end = timeline.reduce((latest, step) => Math.max(latest, step.at_ms + step.ms), 0);
  return {
    tools,
    checked: origin.grounding.checked ?? null,
    unverified: origin.grounding.unverified_numbers,
    verified: origin.grounding.verified,
    hasAnswer: Boolean(origin.answer_markdown),
    regenerated: timeline.some((step) => step.step === "regenerate"),
    model: origin.model,
    fallback: origin.fallback_used,
    modelCalls: num(origin.usage.model_calls),
    inputTokens: num(origin.usage.input_tokens),
    outputTokens: num(origin.usage.output_tokens),
    timeline,
    runMs: trace?.run_ms ?? (timeline.length ? end : null),
    context: trace?.context ?? null,
    followUps: trace?.follow_ups ?? 0,
    card: trace?.card ?? null,
    source: answer ? (answer.cached ? "cache" : "live") : "saved",
    answeredAt: answer ? answer.cached_at : saved?.answered_at ?? null,
    latencyMs: answer ? answer.latency_ms : null,
  };
}

const MAX_ARGUMENTS = 80;

/** A value as plain words: lists joined with ", ", objects as "(key value, ...)", empty values as "". */
function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(formatValue).filter((part) => part !== "").join(", ");
  if (typeof value === "object") {
    const parts = Object.entries(value).map(([key, inner]) => entryText(key, inner)).filter((part) => part !== "");
    return parts.length ? `(${parts.join(", ")})` : "";
  }
  return String(value);
}

const entryText = (key: string, value: unknown) => {
  const text = formatValue(value);
  return text === "" ? "" : `${key.replace(/_/g, " ")} ${text}`;
};

/** {driver: "VER", lap: 28} -> "driver VER · lap 28" (lists and objects spelled out, empty values left out, at most 80 characters). */
export function formatArguments(args: Record<string, unknown>): string {
  const text = Object.entries(args).map(([key, value]) => entryText(key, value)).filter((part) => part !== "").join(" · ");
  return text.length > MAX_ARGUMENTS ? `${text.slice(0, MAX_ARGUMENTS - 1)}…` : text;
}
