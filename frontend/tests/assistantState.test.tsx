import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AiAnswer } from "../src/api/types";
import { useUrlState } from "../src/state/urlState";
import { useView } from "../src/state/view";
import { PreferencesProvider } from "../src/state/preferences";
import { AssistantProvider, useAssistant, useAssistantModal, type Assistant } from "../src/state/assistant";
import * as fx from "./api-fixtures";
import { stubApi, sse, type Routes } from "./helpers";

const QUOTA = "AI quota reached for today; it resets at midnight Pacific time (about 12:30–1:30 PM IST).";
const answerOf = (text: string): AiAnswer => ({ ...fx.aiAnswer, answer_markdown: text });

const baseRoutes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/ai/examples": fx.examplesFan,
};

let current: Assistant;
let modal = false;

function Probe() {
  current = useAssistant();
  const { setSession } = useUrlState();
  modal = useAssistantModal();
  const { setView } = useView();
  return (
    <>
      <button type="button" onClick={() => setView("live")}>Go live</button>
      <button type="button" onClick={() => setSession(9158)}>Switch race</button>
      <output data-testid="steps">{current.turns.at(-1)?.steps.map((s) => s.step).join(",")}</output>
      <output data-testid="status">{current.turns.map((t) => t.status).join(",")}</output>
      <output data-testid="error">{current.turns.at(-1)?.error}</output>
      <output data-testid="count">{current.turns.length}</output>
      <output data-testid="followup">{`${current.followUp.count}|${current.followUp.last ?? ""}`}</output>
    </>
  );
}

async function renderAssistant(routes: Routes, path = "/?drivers=3") {
  const api = stubApi({ ...baseRoutes, ...routes });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <PreferencesProvider>
          <AssistantProvider><Probe /></AssistantProvider>
        </PreferencesProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // The session and lap load before a question can be asked.
  await waitFor(() => {
    act(() => current.ask("warm-up?", { standalone: true }));
    expect(api.posted.length).toBeGreaterThan(0);
  }, { timeout: 4000 });
  return { ...api, ...view };
}

const STREAM = "POST /api/ai/query/stream";
const FULL = "/?drivers=3&view=full";

/** A stream route that answers each question with the next text, and records nothing else. */
function answering(texts: string[]): Routes {
  let n = 0;
  return { [STREAM]: async () => sse([["answer", answerOf(texts[n++] ?? "extra")]]) };
}

const lastPosted = (posted: unknown[]) => posted.at(-1) as Record<string, unknown>;
const settled = () => waitFor(() => expect(screen.getByTestId("status").textContent).not.toContain("pending"));

afterEach(() => vi.unstubAllGlobals());

describe("the assistant state", () => {
  it("shows each live step while the answer streams", async () => {
    let finish: () => void = () => {};
    const gate = new Promise<void>((resolve) => { finish = resolve; });
    const encoder = new TextEncoder();
    const frame = (event: string, data: unknown) => encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    let sent = 0;
    const route = async () => {
      const first = sent++ === 0;
      if (first) return sse([["answer", fx.aiAnswer]]);
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          controller.enqueue(frame("step", { step: "context" }));
          controller.enqueue(frame("step", { step: "model", call: 1 }));
          await gate;
          controller.enqueue(frame("step", { step: "grounding" }));
          controller.enqueue(frame("answer", fx.aiAnswer));
          controller.close();
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    };
    await renderAssistant({ [STREAM]: route });
    await settled();

    const before = Date.now();
    act(() => current.ask("Who won?"));

    await waitFor(() => expect(screen.getByTestId("steps")).toHaveTextContent("context,model"));
    expect(current.turns.at(-1)?.startedAt).toBeGreaterThanOrEqual(before);
    await act(async () => { finish(); });
    await settled();
    expect(screen.getByTestId("steps")).toHaveTextContent("");  // reset on settle
    expect(current.turns.at(-1)?.answer).toEqual(fx.aiAnswer);
  });

  it("sends at most the last two answers, each cut to 4,000 characters", async () => {
    const long = "x".repeat(5000);
    // The full race view: history turns carry no cutoff (the live cutoff on history has its own test).
    const { posted } = await renderAssistant(answering(["warm", "first answer", long, "third answer"]), FULL);
    await settled();

    for (const question of ["Q1", "Q2", "Q3"]) {
      act(() => current.ask(question));
      await settled();
    }
    act(() => current.ask("Q4"));
    await settled();

    // Q1 was asked right after the warm-up (a standalone turn that began the topic), so it carried that turn.
    expect(lastPosted(posted).history).toEqual([
      { question: "Q2", answer: "x".repeat(4000) },
      { question: "Q3", answer: "third answer" },
    ]);
    expect(current.followUp).toEqual({ count: 2, last: "Q4" });
  });

  it("in live mode sends the lap on screen as the cutoff, on the question and on each earlier turn", async () => {
    const { posted } = await renderAssistant({
      ...answering(["warm", "a1", "a2"]),
      "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 },
    });
    await settled();
    expect(lastPosted(posted)).toMatchObject({ at_lap: 9, cutoff_lap: 9 });

    act(() => current.ask("Q1"));
    await settled();
    expect(lastPosted(posted).cutoff_lap).toBe(9);
    expect(lastPosted(posted).history).toEqual([{ question: "warm-up?", answer: "warm", cutoff_lap: 9 }]);
  });

  it("in the full race view sends no cutoff anywhere", async () => {
    const { posted } = await renderAssistant({
      ...answering(["warm", "a1"]),
      "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 },
    }, FULL);
    await settled();

    act(() => current.ask("Q1"));
    await settled();
    expect(lastPosted(posted)).not.toHaveProperty("cutoff_lap");
    expect(lastPosted(posted).history).toEqual([{ question: "warm-up?", answer: "warm" }]);
  });

  it("sends no history after New topic, for an example, or for a card question", async () => {
    const { posted } = await renderAssistant(answering(["warm", "a1", "a2", "a3", "a4", "a5"]), FULL);
    await settled();

    act(() => current.ask("Q1"));
    await settled();
    expect(lastPosted(posted).history).toEqual([{ question: "warm-up?", answer: "warm" }]);

    act(() => current.newTopic());
    expect(current.followUp.count).toBe(0);
    act(() => current.ask("Q2"));
    await settled();
    expect(lastPosted(posted)).not.toHaveProperty("history");

    act(() => current.ask("Q3", { standalone: true }));  // an example
    await settled();
    expect(lastPosted(posted)).not.toHaveProperty("history");

    act(() => current.ask("Q4"));  // a typed follow-up continues from the example
    await settled();
    expect(lastPosted(posted).history).toEqual([{ question: "Q3", answer: "a3" }]);

    act(() => current.ask("Explain the running order.", { card: "running_order", atLap: false, withDrivers: false }));
    await settled();
    const card = lastPosted(posted);
    expect(card).not.toHaveProperty("history");
    expect(card).toMatchObject({ card: "running_order" });
    expect(card).not.toHaveProperty("at_lap");
    expect(card).not.toHaveProperty("drivers");
    expect(current.turns.at(-1)?.card).toBe("running_order");
  });

  it("an error event after progress steps shows the API's message", async () => {
    let n = 0;
    await renderAssistant({
      [STREAM]: async () => (n++ === 0
        ? sse([["answer", fx.aiAnswer]])
        : sse([
          ["step", { step: "context" }],
          ["error", { status: 429, error: { code: "ai_quota", message: QUOTA, details: null } }],
        ])),
    });
    await settled();

    act(() => current.ask("Who won?"));
    await settled();

    expect(screen.getByTestId("error")).toHaveTextContent(QUOTA);
    expect(screen.getByTestId("steps")).toHaveTextContent("");
  });

  it("drops the steps and answer of a question from an earlier conversation", async () => {
    const older = { ...fx.sessions.items[0], session_key: 9158, year: 2025 };
    const streams: ReadableStreamDefaultController<Uint8Array>[] = [];
    const encoder = new TextEncoder();
    const frame = (event: string, data: unknown) => encoder.encode(`event: ${event}
data: ${JSON.stringify(data)}

`);
    let n = 0;
    const route = async () => {
      if (n++ === 0) return sse([["answer", fx.aiAnswer]]);
      return new Response(new ReadableStream<Uint8Array>({ start: (c) => { streams.push(c); } }),
        { status: 200, headers: { "Content-Type": "text/event-stream" } });
    };
    await renderAssistant({
      [STREAM]: route,
      "/api/sessions": { ...fx.sessions, items: [fx.sessions.items[0], older], total: 2 },
      "/api/sessions/9158": { ...fx.sessionDetail, ...older, periods: [] },
      "/api/sessions/9158/drivers": fx.drivers,
      "/api/sessions/9158/state": { ...fx.raceState30, session_key: 9158 },
    });
    await settled();
    act(() => current.ask("Who won?"));
    await waitFor(() => expect(streams).toHaveLength(1));
    await act(async () => { streams[0].enqueue(frame("step", { step: "context" })); });
    await waitFor(() => expect(screen.getByTestId("steps")).toHaveTextContent("context"));

    await userEvent.click(screen.getByRole("button", { name: "Switch race" }));  // a new conversation begins
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("0"));
    await act(async () => {
      streams[0].enqueue(frame("step", { step: "model", call: 1 }));
      streams[0].enqueue(frame("answer", fx.aiAnswer));
      streams[0].close();
      await new Promise((done) => setTimeout(done, 50));
    });

    expect(screen.getByTestId("count")).toHaveTextContent("0");
    expect(screen.getByTestId("steps")).toHaveTextContent("");
    expect(within(document.body).queryByText("done")).toBeNull();
  });

  it("clearing while an answer is pending drops it and lets the next question through", async () => {
    let n = 0;
    const late: ((response: Response) => void)[] = [];
    const route = () => (n++ === 0
      ? Promise.resolve(sse([["answer", fx.aiAnswer]]))
      : n === 2
        ? new Promise<Response>((resolve) => { late.push(resolve); })
        : Promise.resolve(sse([["answer", answerOf("fresh answer")]])));
    const { posted } = await renderAssistant({ [STREAM]: route });
    await settled();

    act(() => current.ask("Slow one"));
    await waitFor(() => expect(late).toHaveLength(1));
    act(() => current.clear());
    expect(screen.getByTestId("count")).toHaveTextContent("0");

    act(() => current.ask("Next one"));  // not blocked by the question still on its way
    await waitFor(() => expect(posted.at(-1)).toMatchObject({ question: "Next one" }));
    await settled();
    await act(async () => {
      late[0](sse([["answer", answerOf("too late")]]));
      await new Promise((done) => setTimeout(done, 50));
    });

    expect(current.turns.map((turn) => turn.question)).toEqual(["Next one"]);
    expect(current.turns[0].answer?.answer_markdown).toBe("fresh answer");
  });

  it("leaves the modal drawer behind on the full page", async () => {
    await renderAssistant({ [STREAM]: answering(["warm"]) }, "/assistant");
    act(() => current.setOpen(true));
    expect(current.fullPage).toBe(true);
    expect(modal).toBe(false);
  });

  it("posts explicit drivers and laps over the URL's drivers", async () => {
    const api = await renderAssistant(answering(["a"]), "/?drivers=3,63");
    await settled();
    act(() => current.ask("Analyse lap 12.", { card: "lap_analysis", drivers: [44], laps: [12] }));
    await settled();
    const body = lastPosted(api.posted);
    expect(body.drivers).toEqual([44]);
    expect(body.laps).toEqual([12]);
  });

  it("sends no laps when none are given", async () => {
    const api = await renderAssistant(answering(["a"]), "/?drivers=3,63");
    await settled();
    act(() => current.ask("Pace?", { card: "pace", laps: [] }));
    await settled();
    expect(lastPosted(api.posted)).not.toHaveProperty("laps");
  });

  it("hides answers given with more of the race than the live view knows", async () => {
    // Review: the server never sees them, but the panel would still show "Who won?" under "Knows: up to lap 9".
    await renderAssistant({
      ...answering(["warm", "Russell won."]),
      "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 },
    }, FULL);
    await settled();
    act(() => current.ask("Who won?"));
    await settled();
    expect(screen.getByTestId("count")).toHaveTextContent("2");

    await userEvent.click(screen.getByRole("button", { name: "Go live" }));

    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });
});

