import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { AiAnswer, AiExamples } from "../src/api/types";
import { AnswerView } from "../src/components/assistant/AnswerView";
import { pageOf, type Turn } from "../src/state/assistant";
import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const apiError = (status: number, code: string, message: string) =>
  json({ error: { code, message, details: null } }, status);

const QUOTA = "AI quota reached for today; it resets at midnight Pacific time (about 12:30–1:30 PM IST).";
const BUSY = "The AI model is busy right now (per-minute limit). Try again in a minute.";
const THINKING = "Thinking… usually 5–20 s";

const examplesEngineer = {
  session_key: 11377, persona: "engineer",
  items: [{ segment: "Strategy", question: "Why did the leader run so long on mediums?", saved: null }],
} satisfies AiExamples;

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/telemetry": fx.telemetry,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/ai/examples": async (_body: unknown, url: URL) =>
    json(url.searchParams.get("persona") === "engineer" ? examplesEngineer : fx.examplesFan),
  "POST /api/ai/query": fx.aiAnswer,
};

/** A window at least as wide as the docked layout (xl), or narrower (the drawer and the sheet). */
function stubWidth(docked: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width") ? docked : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList);
}

/** The docked panel, once the race (lap 30, VER chosen) has loaded. */
async function dockedPanel(extra: Routes = {}) {
  stubWidth(true);
  const api = stubApi({ ...routes, ...extra });
  renderApp("/?drivers=3");
  const panel = await screen.findByRole("complementary", { name: "Assistant" });
  await within(panel).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
  const box = within(panel).getByRole("textbox", { name: "Ask about this race" });
  return { ...api, panel, box };
}

const posts = (calls: string[]) => calls.filter((call) => call === "POST /api/ai/query");

// A second, older race to switch to (the API lists the newest first).
const older = {
  ...fx.sessions.items[0], session_key: 9158, year: 2025, date_start: "2025-09-21T11:00:00Z",
  date_end: "2025-09-21T13:00:00Z",
};
const twoRaces: Routes = {
  "/api/sessions": { ...fx.sessions, items: [fx.sessions.items[0], older], total: 2 },
  "/api/sessions/9158": { ...fx.sessionDetail, ...older, periods: [] },
  "/api/sessions/9158/drivers": fx.drivers,
  "/api/sessions/9158/state": { ...fx.raceState30, session_key: 9158 },
};

async function switchToOlderRace(panel: HTMLElement) {
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Session" }), "9158");
  await within(panel).findByText(/^Asking about: 2025 Baku Race/);
}

describe("the assistant panel", () => {
  it("shows the persona it answers as and switches it", async () => {
    const { panel } = await dockedPanel();

    expect(within(panel).getByText("Answering as: Fan")).toBeInTheDocument();
    expect(await within(panel).findByRole("button", { name: /Who won the race/ })).toBeInTheDocument();

    await userEvent.click(within(panel).getByRole("button", { name: "Switch to Race Engineer" }));

    expect(within(panel).getByText("Answering as: Race Engineer")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Race Engineer" })).toHaveAttribute("aria-checked", "true");
    // The examples follow the persona.
    expect(await within(panel).findByRole("button", { name: /run so long on mediums/ })).toBeInTheDocument();

    await userEvent.click(within(panel).getByRole("button", { name: "Switch to Fan" }));
    expect(within(panel).getByText("Answering as: Fan")).toBeInTheDocument();
  });

  it("shows a saved example answer without asking the model", async () => {
    const { panel, calls } = await dockedPanel();

    const example = await within(panel).findByRole("button", { name: /Who won the race, and by how much\?/ });
    expect(example).toHaveTextContent("Result and podium");
    expect(example).toHaveTextContent("Saved answer");
    expect(within(panel).getByRole("button", { name: /key moments/ })).not.toHaveTextContent("Saved answer");

    await userEvent.click(example);

    expect(within(panel).getByText(/George Russell won by 0\.196 s\./)).toBeInTheDocument();
    expect(within(panel).getByText("Saved answer · 30 Nov 2026")).toBeInTheDocument();
    expect(within(panel).getByText("as Fan · gemini-3.5-flash-lite")).toBeInTheDocument();
    expect(posts(calls)).toEqual([]);
  });

  it("asks the model when an example has no saved answer", async () => {
    const { panel, posted } = await dockedPanel();

    await userEvent.click(await within(panel).findByRole("button", { name: /key moments/ }));

    expect(await within(panel).findByText(/George Russell won the race by 0\.196 s\./)).toBeInTheDocument();
    expect(posted).toHaveLength(1);
    expect(posted[0]).toMatchObject({ question: "What were the key moments of this race?", persona: "fan" });
  });

  it("sends the question with persona, page, lap and drivers", async () => {
    const { box, posted } = await dockedPanel();

    await userEvent.type(box, "Who won?{Enter}");

    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toEqual({
      session_key: 11377, question: "Who won?", persona: "fan", page: "overview", at_lap: 30, drivers: [3],
    });
    expect(box).toHaveValue("");
  });

  it("renders the answer with its checks, evidence and limitations", async () => {
    const { panel, box } = await dockedPanel();

    await userEvent.type(box, "Who won?{Enter}");

    expect(await within(panel).findByText("Numbers checked against the data")).toBeInTheDocument();
    const log = within(panel).getByRole("log", { name: "Conversation" });
    expect(within(log).getByText("Who won?")).toBeInTheDocument();
    expect(log.querySelector("strong")).toHaveTextContent("What happened:");
    expect(within(log).getAllByRole("listitem").map((li) => li.textContent)).toContain(
      "Max Verstappen finished second, 0.196 s behind.");
    expect(within(log).getByText("as Fan · gemini-3.5-flash-lite")).toBeInTheDocument();

    const evidence = within(log).getByText("Evidence").closest("details")!;
    expect(within(evidence).getByText("Race result")).toBeInTheDocument();
    const limitations = within(log).getByText("Limitations").closest("details")!;
    expect(within(limitations).getByText(fx.aiAnswer.limitations[1])).toBeInTheDocument();
    expect(within(panel).queryByText(THINKING)).toBeNull();
  });

  it("explains quota and busy errors", async () => {
    let n = 0;
    const { panel, box } = await dockedPanel({
      "POST /api/ai/query": async () => (n++ === 0 ? apiError(429, "ai_quota", QUOTA) : apiError(429, "ai_busy", BUSY)),
    });

    await userEvent.type(box, "Who won?{Enter}");
    expect(await within(panel).findByRole("alert")).toHaveTextContent(QUOTA);

    await userEvent.type(box, "Who was second?{Enter}");
    await waitFor(() => expect(within(panel).getAllByRole("alert")).toHaveLength(2));
    expect(within(panel).getAllByRole("alert")[1]).toHaveTextContent(BUSY);
  });

  it("says when the API can't be reached", async () => {
    const { panel, box } = await dockedPanel({
      "POST /api/ai/query": async () => { throw new TypeError("Failed to fetch"); },
    });

    await userEvent.type(box, "Who won?{Enter}");

    expect(await within(panel).findByRole("alert"))
      .toHaveTextContent("Couldn't reach the API. Check your connection and try again.");
  });

  it("does not send twice while an answer is pending", async () => {
    // Review Focus 3: a slow answer (or a backend waking up) must not let a second question through.
    const { panel, box, calls } = await dockedPanel({ "POST /api/ai/query": () => new Promise<Response>(() => {}) });

    await userEvent.type(box, "Who won?{Enter}");
    const thinking = await within(panel).findByText(THINKING);
    expect(thinking.closest("[aria-live]")).toHaveAttribute("aria-live", "polite");

    await userEvent.type(box, "And who was second?{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Ask the assistant about this card" }));

    expect(posts(calls)).toHaveLength(1);
    expect(box).toHaveValue("And who was second?");  // kept for when the answer arrives
    expect(within(panel).getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("labels an answer with the persona it was asked as", async () => {
    // Review Focus 5: switching persona while an answer is on its way doesn't relabel it.
    let resolve: (response: Response) => void = () => {};
    const { panel, box, posted } = await dockedPanel({
      "POST /api/ai/query": () => new Promise<Response>((r) => { resolve = r; }),
    });

    await userEvent.type(box, "Who won?{Enter}");
    await within(panel).findByText(THINKING);
    await userEvent.click(screen.getByRole("radio", { name: "Race Engineer" }));
    expect(within(panel).getByText("Answering as: Race Engineer")).toBeInTheDocument();

    resolve(json(fx.aiAnswer));

    expect(await within(panel).findByText("as Fan · gemini-3.5-flash-lite")).toBeInTheDocument();
    expect(posted[0]).toMatchObject({ persona: "fan" });
  });

  it("starts a new conversation when the session changes", async () => {
    // I3: answers about one race must never sit under "Asking about: <another race>".
    const { panel, box } = await dockedPanel(twoRaces);
    await userEvent.type(box, "Who won?{Enter}");
    await within(panel).findByText("Numbers checked against the data");

    await switchToOlderRace(panel);

    expect(within(panel).queryByText("Who won?")).toBeNull();
    expect(within(panel).queryByText("Numbers checked against the data")).toBeNull();
    expect(await within(panel).findByRole("button", { name: /key moments/ })).toBeInTheDocument();
  });

  it("drops an answer that arrives after the session changes", async () => {
    // I3: a slow answer about the old race must not land under the new one, nor hold up a question about it.
    const answers: ((response: Response) => void)[] = [];
    const { panel, box, posted } = await dockedPanel({
      ...twoRaces, "POST /api/ai/query": () => new Promise<Response>((r) => { answers.push(r); }),
    });
    await userEvent.type(box, "Who won?{Enter}");
    await within(panel).findByText(THINKING);

    await switchToOlderRace(panel);
    expect(within(panel).queryByText(THINKING)).toBeNull();
    await userEvent.type(box, "Who was second?{Enter}");
    await waitFor(() => expect(posted).toHaveLength(2));
    expect(posted[1]).toMatchObject({ session_key: 9158, question: "Who was second?" });

    answers[0](json(fx.aiAnswer));  // the old race's answer arrives late
    await act(() => new Promise((settled) => setTimeout(settled, 50)));
    const log = within(panel).getByRole("log", { name: "Conversation" });
    expect(within(log).queryByText("Numbers checked against the data")).toBeNull();
    expect(within(panel).getByText(THINKING)).toBeInTheDocument();  // still waiting for the new race's answer

    answers[1](json(fx.aiAnswer));
    expect(await within(log).findByText("Numbers checked against the data")).toBeInTheDocument();
    expect(within(log).queryByText("Who won?")).toBeNull();
    expect(within(log).getAllByText("Numbers checked against the data")).toHaveLength(1);
  });

  it("adds a new line with Shift+Enter and counts near the limit", async () => {
    const { panel, box, calls } = await dockedPanel();

    await userEvent.type(box, "Line one{Shift>}{Enter}{/Shift}Line two");

    expect(box).toHaveValue("Line one\nLine two");
    expect(posts(calls)).toEqual([]);
    expect(box).toHaveAttribute("maxLength", "500");

    fireEvent.change(box, { target: { value: "a".repeat(400) } });
    expect(within(panel).queryByText("400/500")).toBeNull();
    fireEvent.change(box, { target: { value: "a".repeat(432) } });
    expect(within(panel).getByText("432/500")).toBeInTheDocument();

    fireEvent.change(box, { target: { value: "   " } });
    expect(within(panel).getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("asks about the running order from its card", async () => {
    const { panel, posted } = await dockedPanel();

    await userEvent.click(screen.getByRole("button", { name: "Ask the assistant about this card" }));

    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({ question: "Explain the running order at lap 30.", at_lap: 30 });
    expect(await within(panel).findByText("Numbers checked against the data")).toBeInTheDocument();
  });

  it("clears the conversation and brings the examples back", async () => {
    const { panel, box } = await dockedPanel();
    expect(within(panel).queryByRole("button", { name: "Clear conversation" })).toBeNull();

    await userEvent.type(box, "Who won?{Enter}");
    await within(panel).findByText("Numbers checked against the data");
    await userEvent.click(within(panel).getByRole("button", { name: "Clear conversation" }));

    expect(within(panel).queryByText("Who won?")).toBeNull();
    expect(within(panel).getByRole("button", { name: /key moments/ })).toBeInTheDocument();
    expect(box).toHaveFocus();
  });

  it("opens as a drawer below the docked width and closes with Escape", async () => {
    stubWidth(false);
    stubApi(routes);
    renderApp("/?drivers=3");

    const button = await screen.findByRole("button", { name: "Assistant" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("complementary", { name: "Assistant" })).toBeNull();  // hidden until opened

    await userEvent.click(button);

    const dialog = screen.getByRole("dialog", { name: "Assistant" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(within(dialog).getByRole("textbox", { name: "Ask about this race" })).toHaveFocus();

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();

    // "Close assistant" does the same.
    await userEvent.click(button);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close assistant" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });

  it("keeps the HISTORICAL REPLAY badge in view as a drawer or sheet", async () => {
    // I2, a Global Constraint: the phone sheet covers the whole frame, and the drawer covers the strip's badge.
    stubWidth(false);
    stubApi(routes);
    renderApp("/?drivers=3");

    await userEvent.click(await screen.findByRole("button", { name: "Assistant" }));

    const badge = within(screen.getByRole("dialog", { name: "Assistant" })).getByText("HISTORICAL REPLAY");
    expect(badge).toBeVisible();
    expect(badge).toHaveAttribute("title", "Recorded race data replayed from OpenF1. Not live.");
  });

  it("leaves the badge to the strip beside it when docked", async () => {
    const { panel } = await dockedPanel();

    expect(within(panel).queryByText("HISTORICAL REPLAY")).toBeNull();
    expect(within(screen.getByRole("region", { name: "Race at this moment" })).getByText("HISTORICAL REPLAY"))
      .toBeVisible();
  });
});

describe("pageOf", () => {
  it("names the page the question comes from", () => {
    expect(pageOf("/")).toBe("overview");
    expect(pageOf("/driver/3")).toBe("driver");
    expect(pageOf("/compare")).toBe("compare");
    expect(pageOf("/anomalies")).toBe("anomalies");
    expect(pageOf("/anomalies/42")).toBe("anomalies");
    expect(pageOf("/replay")).toBe("replay");
    expect(pageOf("/assistant")).toBe("assistant");
    expect(pageOf("/elsewhere")).toBeUndefined();
  });
});

describe("AnswerView", () => {
  const turn = (answer: Partial<AiAnswer>): Turn => ({
    id: "1", question: "Q", persona: "engineer", status: "done", answer: { ...fx.aiAnswer, ...answer },
  });

  it("flags numbers it couldn't check and answers from the cache", () => {
    render(<AnswerView turn={turn({
      grounding: { verified: false, unverified_numbers: ["3.2", "1.1"] }, cached: true,
      cached_at: "2026-11-30T10:00:00Z",
    })} />);

    expect(screen.getByText("Some numbers couldn't be checked: 3.2, 1.1")).toBeInTheDocument();
    expect(screen.queryByText("Numbers checked against the data")).toBeNull();
    expect(screen.getByText("From the answer cache")).toBeInTheDocument();
    expect(screen.getByText("as Race Engineer · gemini-3.5-flash-lite")).toBeInTheDocument();
  });

  it("shows the message when the model gave no answer, and names tools in plain words", () => {
    const call = fx.aiAnswer.tool_calls[0];
    render(<AnswerView turn={turn({
      answer_markdown: null, message: "The model's reply was blocked, so there's no answer to show.",
      tool_calls: [call, { ...call, name: "compare_drivers" }, { ...call, name: "get_stint_summary" }],
    })} />);

    expect(screen.getByText("The model's reply was blocked, so there's no answer to show.")).toBeInTheDocument();
    expect(screen.queryByText("Numbers checked against the data")).toBeNull();
    const evidence = screen.getByText("Evidence").closest("details")!;
    expect(within(evidence).getByText("Race result")).toBeInTheDocument();
    expect(within(evidence).getByText("Driver comparison")).toBeInTheDocument();
    expect(within(evidence).getByText("get stint summary")).toBeInTheDocument();
  });
});
