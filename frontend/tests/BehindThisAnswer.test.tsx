import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { BehindThisAnswer } from "../src/components/assistant/BehindThisAnswer";
import { traceView } from "../src/components/assistant/trace";
import type { Turn } from "../src/state/assistant";
import * as fx from "./api-fixtures";

const turn = (patch: Partial<Turn>): Turn => ({
  id: "1", question: "Who won?", persona: "fan", status: "done", steps: [], startedAt: 0, ...patch,
});
const view = (patch: Partial<Turn>) => traceView(turn(patch))!;

describe("BehindThisAnswer", () => {
  it("walks through the six stages with timings, data used and the number check", () => {
    render(<BehindThisAnswer view={view({ answer: fx.aiAnswer })} />);
    const stages = within(screen.getByRole("list", { name: "Pipeline stages" })).getAllByRole("listitem", {});
    const headings = screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent);
    expect(headings).toEqual([
      "Question and context", "Tools chosen", "Tools run", "Answer written", "Numbers checked", "Cached and logged",
    ]);
    expect(stages.length).toBeGreaterThanOrEqual(6);
    expect(screen.getByText("Gemini picked 1 tool in one step")).toBeInTheDocument();
    expect(screen.getByText("Python analytics on the race database")).toBeInTheDocument();
    expect(screen.getByText("38 ms")).toBeInTheDocument();
    expect(screen.getByText("22 results")).toBeInTheDocument();
    expect(screen.getByText("gemini-3.5-flash-lite")).toBeInTheDocument();
    expect(screen.getByText("2 model calls")).toBeInTheDocument();
    expect(screen.getByText("2,140 tokens in · 96 out")).toBeInTheDocument();
    expect(screen.getByText("All 4 numbers were found in the data the tools and the race context provided")).toBeInTheDocument();
    expect(screen.getByText("Logged. The same question is answered from the cache for 7 days")).toBeInTheDocument();
  });

  it("reports unverified numbers, cache and saved sources, and answers with no tools", () => {
    const { rerender } = render(<BehindThisAnswer view={{
      ...view({ answer: fx.aiAnswer }), verified: false, unverified: ["7.5", "12"], regenerated: true,
    }} />);
    expect(screen.getByText("Not found in the data: 7.5, 12")).toBeInTheDocument();
    expect(screen.getByText("Rewritten once to drop unchecked numbers")).toBeInTheDocument();

    rerender(<BehindThisAnswer view={{ ...view({ answer: fx.aiAnswer }), tools: [], checked: 0 }} />);
    expect(screen.getByText("No tools: answered from the session context")).toBeInTheDocument();
    expect(screen.getByText("No numbers to check")).toBeInTheDocument();

    rerender(<BehindThisAnswer view={view({ answer: { ...fx.aiAnswer, cached: true, cached_at: "2026-12-01T10:00:00Z" } })} />);
    expect(screen.getByText("Served from the answer cache in 5,726 ms; first answered 1 Dec 2026")).toBeInTheDocument();

    rerender(<BehindThisAnswer view={view({ saved: fx.examplesFan.items[0].saved! })} />);
    expect(screen.getByText(/^Saved example answer from \d+ \w+ 2026$/)).toBeInTheDocument();
  });

  it("shows what the model was told and the data it saw on request", async () => {
    const { unmount } = render(<BehindThisAnswer view={view({ answer: fx.aiAnswer })} />);
    const told = screen.getByText("What the model was told").closest("details")!;
    expect(told).not.toHaveAttribute("open");
    await userEvent.click(screen.getByText("What the model was told"));
    expect(told).toHaveAttribute("open");
    expect(within(told).getByText("Session: 2026 Baku Race, lap 30.")).toBeInTheDocument();
    const saw = screen.getByText("Data the model saw").closest("details")!;
    expect(saw.textContent).toContain("classification");
    unmount();

    render(<BehindThisAnswer view={view({ saved: fx.examplesFan.items[0].saved! })} />);
    expect(screen.queryByText("Data the model saw")).toBeNull();
  });

  it("says when there is no context recorded", () => {
    render(<BehindThisAnswer view={view({ answer: { ...fx.aiAnswer, trace: null } })} />);
    expect(screen.getByText("Not recorded for this answer")).toBeInTheDocument();
    expect(screen.getByText("Timing wasn't recorded for this answer")).toBeInTheDocument();
  });

  it("summarises the timing bar for screen readers", () => {
    render(<BehindThisAnswer view={view({ answer: fx.aiAnswer })} />);
    const bar = screen.getByRole("img", { name: /^Answered in 5\.7 s: / });
    expect(bar.getAttribute("aria-label")).toBe(
      "Answered in 5.7 s: context 180 ms, model 2.1 s, tools 340 ms, model 3.1 s, checks 2 ms");
    expect(screen.getByText("2 ms")).toBeInTheDocument();
    expect(screen.getByText("Choosing tools")).toBeInTheDocument();
    expect(screen.getByText("Writing answer")).toBeInTheDocument();
  });

  it("doesn't claim numbers were missing when they simply weren't checked", () => {
    render(<BehindThisAnswer view={{
      ...view({ answer: fx.aiAnswer }), verified: false, unverified: [], checked: null, model: null, fallback: false,
      tools: [{ ...view({ answer: fx.aiAnswer }).tools[0], dataUsed: { results: 1 } }],
    }} />);
    expect(screen.getByText("Numbers weren't checked for this answer")).toBeInTheDocument();
    expect(screen.queryByText(/Not found in the data/)).toBeNull();
    expect(screen.getByText("1 result")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Answer written" }).parentElement?.querySelector("p:empty")).toBeNull();
  });

  it("says only what happened: steps, cache, number wording and no tools", () => {
    const base = view({ answer: fx.aiAnswer });
    const { rerender } = render(<BehindThisAnswer view={{ ...base, tools: [base.tools[0], base.tools[0]] }} />);
    expect(screen.getByText("Gemini picked 2 tools in one step")).toBeInTheDocument();

    const tools = { step: "tools" as const, at_ms: 0, ms: 5, detail: {} };
    rerender(<BehindThisAnswer view={{ ...base, tools: [base.tools[0], base.tools[0], base.tools[0]],
      timeline: [tools, tools] }} />);
    expect(screen.getByText("Gemini picked 3 tools over 2 steps")).toBeInTheDocument();

    rerender(<BehindThisAnswer view={{ ...base, tools: [base.tools[0]], timeline: [], runMs: null }} />);
    expect(screen.getByText("Gemini picked 1 tool")).toBeInTheDocument();

    rerender(<BehindThisAnswer view={{ ...base, tools: [], checked: 1 }} />);
    expect(screen.getByText("No tools were run")).toBeInTheDocument();
    expect(screen.queryByText("Python analytics on the race database")).toBeNull();
    expect(screen.getByText("The one number was found in the data the tools and the race context provided"))
      .toBeInTheDocument();

    rerender(<BehindThisAnswer view={{ ...base, verified: false, unverified: ["12"] }} />);
    expect(screen.getByText("Logged. Answers with unchecked numbers aren't cached")).toBeInTheDocument();
    rerender(<BehindThisAnswer view={{ ...base, hasAnswer: false }} />);
    expect(screen.getByText("Logged. Answers with unchecked numbers aren't cached")).toBeInTheDocument();
  });

  it("names the card by its title and shows sub-second steps in milliseconds", () => {
    render(<BehindThisAnswer view={{ ...view({ answer: fx.aiAnswer }), card: "takeaways" }} />);
    expect(screen.getByText("Asked from the Key takeaways card")).toBeInTheDocument();
    expect(screen.getByText("340 ms")).toBeInTheDocument();
    expect(screen.getByText("2.1 s")).toBeInTheDocument();
  });
});
