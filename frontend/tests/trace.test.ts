import { describe, expect, it } from "vitest";

import type { ProgressEvent } from "../src/api/types";
import { stepLabel, toolLabel } from "../src/components/assistant/labels";
import { formatArguments, traceView } from "../src/components/assistant/trace";
import type { Turn } from "../src/state/assistant";
import * as fx from "./api-fixtures";

const turn = (patch: Partial<Turn>): Turn => ({
  id: "1", question: "Who won?", persona: "fan", status: "done", steps: [], startedAt: 0, ...patch,
});

describe("traceView", () => {
  it("builds the view of a live answer", () => {
    const view = traceView(turn({ answer: fx.aiAnswer }));
    expect(view).toMatchObject({
      source: "live", checked: 4, verified: true, regenerated: false, model: "gemini-3.5-flash-lite",
      modelCalls: 2, inputTokens: 2140, outputTokens: 96, context: "Session: 2026 Baku Race, lap 30.",
      latencyMs: 5726,
    });
    expect(view?.tools[0]).toMatchObject({
      name: "get_race_result", label: "Race result", durationMs: 38, dataUsed: { results: 22 },
    });
    expect(view?.tools[0].result).toBeDefined();
    expect(view?.timeline).toHaveLength(5);
    expect(view?.runMs).toBe(5724 + 2);  // no run_ms recorded: the end of the last step
  });

  it("marks a cached answer and a saved one", () => {
    const cached = traceView(turn({ answer: { ...fx.aiAnswer, cached: true, cached_at: "2026-12-01T10:00:00Z" } }));
    expect(cached).toMatchObject({ source: "cache", answeredAt: "2026-12-01T10:00:00Z", latencyMs: 5726 });

    const saved = fx.examplesFan.items[0].saved!;
    const view = traceView(turn({ saved }));
    expect(view).toMatchObject({ source: "saved", answeredAt: saved.answered_at, checked: 4 });
    expect(view?.tools[0].result).toBeUndefined();
  });

  it("an answer without a trace still shows its tools and checks", () => {
    const view = traceView(turn({ answer: { ...fx.aiAnswer, trace: null } }));
    expect(view).toMatchObject({ timeline: [], runMs: null, context: null, followUps: 0, card: null, checked: 4 });
    expect(view?.tools).toHaveLength(1);
  });

  it("is null when there is nothing to show", () => {
    expect(traceView(turn({}))).toBeNull();
    expect(traceView(turn({ answer: { ...fx.aiAnswer, tool_calls: [], trace: null,
      grounding: { verified: false, unverified_numbers: [] }, message: "quota" } }))).toBeNull();
  });

  it("notes a rewrite", () => {
    const trace = { ...fx.answerTrace, timeline: [...fx.answerTrace.timeline,
      { step: "regenerate" as const, at_ms: 6000, ms: 10, detail: {} }] };
    expect(traceView(turn({ answer: { ...fx.aiAnswer, trace } }))?.regenerated).toBe(true);
  });
});

describe("labels", () => {
  it("labels every step", () => {
    expect(stepLabel({ step: "tools", tools: ["get_lap_times", "get_race_result"] }))
      .toBe("Running Lap times and Race result");
    expect(stepLabel({ step: "tools", tools: ["get_lap_times", "get_race_result", "analyze_lap"] }))
      .toBe("Running Lap times, Race result and Lap analysis");
    expect(stepLabel({ step: "model", call: 2, after_tools: true })).toBe("Writing the answer");
    expect(stepLabel({ step: "model", call: 1 })).toBe("Choosing the tools to run");
    expect(stepLabel({ step: "context" })).toBe("Reading the race context");
    expect(stepLabel({ step: "grounding" })).toBe("Checking every number against the data");
    expect(stepLabel({ step: "regenerate", unverified: ["3", "4"] })).toBe("Rewriting: 2 numbers weren't in the data");
    expect(stepLabel({ step: "regenerate", unverified: ["3"] })).toBe("Rewriting: 1 number wasn't in the data");
    expect(stepLabel({ step: "switch", to: "gemini-3.5-flash-lite", reason: "overloaded" }))
      .toBe("Switching to gemini-3.5-flash-lite (model busy)");
    expect(stepLabel({ step: "switch", to: "x", reason: "quota" })).toBe("Switching to x (daily quota used)");
    expect(stepLabel({ step: "wait", seconds: 12 } satisfies ProgressEvent))
      .toBe("Waiting 12 s for the per-minute limit");
  });

  it("names every tool", () => {
    expect(toolLabel("analyze_race_event")).toBe("Safety Car impact");
    expect(toolLabel("get_sector_benchmark")).toBe("Sector benchmark");
    expect(toolLabel("something_new")).toBe("something new");
  });

  it("formats arguments compactly", () => {
    expect(formatArguments({ driver: "VER", lap: 28 })).toBe("driver VER · lap 28");
    expect(formatArguments({ drivers: [1, 4], lap_range: "1-5" })).toBe("drivers 1, 4 · lap range 1-5");
    expect(formatArguments({})).toBe("");
    expect(formatArguments({ q: "x".repeat(200) })).toHaveLength(80);
    expect(formatArguments({ q: "x".repeat(200) }).endsWith("…")).toBe(true);
  });

  it("formats nested values and drops empty ones", () => {
    expect(formatArguments({ drivers: [], lap: 5 })).toBe("lap 5");
    expect(formatArguments({ driver: null, topic: "" })).toBe("");
    expect(formatArguments({ window: { from_lap: 10, to_lap: 12 } })).toBe("window (from lap 10, to lap 12)");
    expect(formatArguments({ pairs: [{ a: 1, b: 4 }, { a: 16, b: 44 }] })).toBe("pairs (a 1, b 4), (a 16, b 44)");
    expect(formatArguments({ filter: {} })).toBe("");
  });
});
