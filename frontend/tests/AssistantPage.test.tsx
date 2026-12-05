import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AiAnswer } from "../src/api/types";
import { TOOL_CATALOGUE } from "../src/components/assistant/labels";
import * as fx from "./api-fixtures";
import { renderApp, sse, stubApi, type Routes } from "./helpers";

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });

const lapAnswer: AiAnswer = {
  ...fx.aiAnswer,
  answer_markdown: "**What happened:** Verstappen's best clean lap was 1:41.2.",
  tool_calls: [{ ...fx.aiAnswer.tool_calls[0], name: "get_lap_times" }],
};

let asked = 0;
const routes = (): Routes => ({
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/telemetry": fx.telemetry,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/ai/examples": async () => json(fx.examplesFan),
  "POST /api/ai/query/stream": async () => sse([["answer", asked++ === 0 ? fx.aiAnswer : lapAnswer]]),
});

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

/** The full page at xl width, once the race has loaded. */
async function fullPage(path = "/assistant?session=11377&drivers=3") {
  asked = 0;
  stubWidth(true);
  const api = stubApi(routes());
  renderApp(path);
  const card = await screen.findByRole("region", { name: "Race assistant" });
  await within(card).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
  const box = within(card).getByRole("textbox", { name: "Ask about this race" });
  return { ...api, card, box };
}

const inspector = () => screen.getByRole("region", { name: "Behind this answer" });

afterEach(() => vi.unstubAllGlobals());

describe("the full-page assistant", () => {
  it("opens at /assistant without the docked panel", async () => {
    const { card } = await fullPage();

    expect(screen.queryByRole("complementary", { name: "Assistant" })).toBeNull();
    expect(within(card).getByRole("heading", { name: "Race assistant" })).toBeInTheDocument();
    expect(within(card).getByText("Answering as: Fan")).toBeInTheDocument();
    expect(within(inspector()).getByText("Ask a question or pick an example to see how the answer is built."))
      .toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assistant" })).toBeNull();  // the drawer button has nothing to open
  });

  it("shows the newest answer's pipeline in the inspector", async () => {
    const { box } = await fullPage();

    await userEvent.type(box, "Who won?{Enter}");

    expect(await within(inspector()).findByText("Tools run")).toBeInTheDocument();
    expect(within(inspector()).getAllByText("Race result").length).toBeGreaterThan(0);
  });

  it("inspects an earlier answer when its Behind this answer button is pressed", async () => {
    const { box, card } = await fullPage();
    await userEvent.type(box, "Who won?{Enter}");
    await within(inspector()).findByText("Tools run");
    await userEvent.type(box, "How fast was Verstappen?{Enter}");
    await waitFor(() => expect(within(inspector()).getAllByText("Lap times").length).toBeGreaterThan(0));
    expect(within(inspector()).queryByText("Race result")).toBeNull();

    const log = within(card).getByRole("log", { name: "Conversation" });
    const [first, second] = within(log).getAllByRole("button", { name: "Behind this answer" });
    expect(second.closest("[data-turn]")).toHaveClass("ring-2");
    await userEvent.click(first);

    await waitFor(() => expect(within(inspector()).getAllByText("Race result").length).toBeGreaterThan(0));
    expect(within(inspector()).queryByText("Lap times")).toBeNull();
    expect(first.closest("[data-turn]")).toHaveClass("ring-2");
    expect(second.closest("[data-turn]")).not.toHaveClass("ring-2");
  });

  it("keeps the conversation when moving between the panel and the full page", async () => {
    asked = 0;
    stubWidth(true);
    stubApi(routes());
    renderApp("/?session=11377&drivers=3");
    const panel = await screen.findByRole("complementary", { name: "Assistant" });
    await within(panel).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
    await userEvent.type(within(panel).getByRole("textbox", { name: "Ask about this race" }), "Who won?{Enter}");
    await within(panel).findByText("Numbers checked against the data");

    await userEvent.click(within(panel).getByRole("link", { name: "Open the assistant full page" }));

    const card = await screen.findByRole("region", { name: "Race assistant" });
    expect(screen.queryByRole("complementary", { name: "Assistant" })).toBeNull();
    expect(within(card).getByText("Who won?")).toBeInTheDocument();
    expect(within(card).getByText("Numbers checked against the data")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Overview" }));
    const back = await screen.findByRole("complementary", { name: "Assistant" });
    expect(within(back).getByText("Who won?")).toBeInTheDocument();
  });

  it("keeps a half-typed question when moving from the panel to the full page", async () => {
    asked = 0;
    stubWidth(true);
    stubApi(routes());
    renderApp("/?session=11377&drivers=3");
    const panel = await screen.findByRole("complementary", { name: "Assistant" });
    await within(panel).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
    await userEvent.type(within(panel).getByRole("textbox", { name: "Ask about this race" }), "Why did Leclerc pit");

    await userEvent.click(within(panel).getByRole("link", { name: "Open the assistant full page" }));

    const card = await screen.findByRole("region", { name: "Race assistant" });
    expect(within(card).getByRole("textbox", { name: "Ask about this race" })).toHaveValue("Why did Leclerc pit");
  });

  it("sending clears the shared draft", async () => {
    asked = 0;
    stubWidth(true);
    stubApi(routes());
    renderApp("/?session=11377&drivers=3");
    const panel = await screen.findByRole("complementary", { name: "Assistant" });
    await within(panel).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
    await userEvent.type(within(panel).getByRole("textbox", { name: "Ask about this race" }), "Who won?{Enter}");
    await within(panel).findByText("Numbers checked against the data");

    await userEvent.click(within(panel).getByRole("link", { name: "Open the assistant full page" }));

    const card = await screen.findByRole("region", { name: "Race assistant" });
    expect(within(card).getByRole("textbox", { name: "Ask about this race" })).toHaveValue("");
  });

  it("keeps the race, persona and lap in the navigation links, and the drivers on the page they were picked on", async () => {
    stubWidth(true);
    stubApi(routes());
    renderApp("/?session=11377&lap=12&drivers=3&persona=engineer");
    const nav = await screen.findByRole("navigation", { name: "Pages" });

    for (const name of ["Overview", "Assistant"]) {
      const href = within(nav).getByRole("link", { name }).getAttribute("href") ?? "";
      expect(href).toContain("session=11377");
      expect(href).toContain("lap=12");
      expect(href).toContain("persona=engineer");
    }
    expect(within(nav).getByRole("link", { name: "Overview" }).getAttribute("href")).toContain("drivers=3");
    expect(within(nav).getByRole("link", { name: "Assistant" }).getAttribute("href")).not.toContain("drivers");
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Assistant" })).not.toHaveAttribute("aria-current");
  });

  it("lists the tools the assistant can use", async () => {
    await fullPage();

    const tools = screen.getByRole("region", { name: "What the assistant can use" });
    expect(within(tools).getAllByRole("listitem")).toHaveLength(15);
    expect(TOOL_CATALOGUE).toHaveLength(15);
    expect(within(tools).getByText("Circuit profile")).toBeInTheDocument();
    expect(within(tools).getByText(/curated background, never evidence/)).toBeInTheDocument();
  });

  it("keeps the inline fold and has no inspector below xl", async () => {
    asked = 0;
    stubWidth(false);
    stubApi(routes());
    renderApp("/assistant?session=11377&drivers=3");
    const card = await screen.findByRole("region", { name: "Race assistant" });
    await within(card).findByText("Asking about: 2026 Baku Race · lap 30 · VER");

    await userEvent.type(within(card).getByRole("textbox", { name: "Ask about this race" }), "Who won?{Enter}");

    const fold = (await within(card).findByText("Behind this answer")).closest("details");
    expect(fold).not.toBeNull();
    expect(within(card).queryByRole("button", { name: "Behind this answer" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Behind this answer" })).toBeNull();  // no inspector card
  });

  it("says what a follow-up carries and starts a new topic on request", async () => {
    const { box, card } = await fullPage();
    expect(within(card).queryByText(/^Follow-up:/)).toBeNull();

    await userEvent.type(box, "Who won?{Enter}");
    expect(await within(card).findByText("Follow-up: sends your last 1 answer as context")).toBeInTheDocument();

    await userEvent.click(within(card).getByRole("button", { name: "New topic" }));
    expect(within(card).queryByText(/^Follow-up:/)).toBeNull();
  });

  it("does not pop the drawer open when going back to the Overview below xl", async () => {
    asked = 0;
    stubWidth(false);
    stubApi(routes());
    renderApp("/assistant?session=11377&drivers=3");
    const card = await screen.findByRole("region", { name: "Race assistant" });
    await within(card).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
    await userEvent.type(within(card).getByRole("textbox", { name: "Ask about this race" }), "Who won?{Enter}");
    await within(card).findByText("Numbers checked against the data");

    await userEvent.click(screen.getByRole("link", { name: "Overview" }));

    await waitFor(() => expect(screen.queryByRole("region", { name: "Race assistant" })).toBeNull());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Assistant" })).toHaveAttribute("aria-expanded", "false");
  });

  it("offers Clear conversation while an answer is pending, and the next question goes through", async () => {
    asked = 0;
    stubWidth(true);
    const { posted } = stubApi({
      ...routes(),
      "POST /api/ai/query/stream": () => new Promise<Response>(() => {}),
    });
    renderApp("/assistant?session=11377&drivers=3");
    const card = await screen.findByRole("region", { name: "Race assistant" });
    await within(card).findByText("Asking about: 2026 Baku Race · lap 30 · VER");
    const box = within(card).getByRole("textbox", { name: "Ask about this race" });

    await userEvent.type(box, "Who won?{Enter}");
    await within(card).findAllByText("Sending your question…");
    await userEvent.click(within(card).getByRole("button", { name: "Clear conversation" }));
    expect(within(card).queryByText("Who won?")).toBeNull();

    await userEvent.type(box, "Who was second?{Enter}");
    await waitFor(() => expect(posted).toHaveLength(2));
  });
});
