import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CARD_ASKS } from "../src/components/assistant/cardAsks";
import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, sse, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/story": fx.story,
  "/api/sessions/11377/sectors": fx.sectors,
  "/api/sessions/11377/takeaways": fx.takeawaysFan,
  "/api/sessions/11377/results": fx.results,
  "/api/sessions/11377/race-progress": fx.raceProgress,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "POST /api/ai/query/stream": async () => sse([["answer", fx.aiAnswer]]),
};

const TITLES = ["Key takeaways", "Result", "Race story", "Running order", "Positions", "Gap to the leader",
  "Highlights", "Tyre strategy", "Teammate battles", "Sector times"];

describe("FanOverview", () => {
  it("renders every fan card in order", async () => {
    stubApi({
      "/api/sessions": fx.sessions,
      "/api/sessions/11377": fx.sessionDetail,
      "/api/sessions/11377/state": fx.raceState30,
      "/api/sessions/11377/drivers": fx.drivers,
      "/api/sessions/11377/story": fx.story,
      "/api/sessions/11377/sectors": fx.sectors,
      "/api/sessions/11377/takeaways": fx.takeawaysFan,
      "/api/sessions/11377/results": fx.results,
      "/api/sessions/11377/race-progress": fx.raceProgress,
      "/health": fx.health,
      "/api/replay/status": fx.replayStatus,
    });
    renderApp("/?persona=fan");

    await screen.findByRole("region", { name: "Key takeaways" });
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent ?? "");
    const wanted = ["Key takeaways", "Result", "Race story", "Running order", "Gap", "Positions",
      "Tyre strategy", "Highlights", "Teammate battles", "Sector times"];
    const order = wanted.map((w) => headings.findIndex((h) => h.startsWith(w)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("lays the cards out as a bento grid: rows that mix sizes", async () => {
    stubApi(routes);
    renderApp("/?persona=fan");
    await screen.findByRole("region", { name: "Key takeaways" });

    const span = (title: string) => screen.getByRole("region", { name: title }).closest("main > div");
    // [card, wide tier (from 64rem of room), narrow tier (42–64rem, e.g. a 1440 px laptop with the assistant)].
    // Every row sums to 12 in both tiers: no holes.
    const spans: [string, string, string][] = [
      ["Key takeaways", "@5xl:col-span-8", "@2xl:col-span-6"], ["Result", "@5xl:col-span-4", "@2xl:col-span-6"],
      ["Race story", "@5xl:col-span-4", "@2xl:col-span-5"], ["Running order", "@5xl:col-span-4", "@2xl:col-span-7"],
      ["Gap to the leader", "@5xl:col-span-4", "@2xl:col-span-12"],
      ["Positions", "col-span-full", "col-span-full"],
      ["Tyre strategy", "@5xl:col-span-8", "@2xl:col-span-12"], ["Highlights", "@5xl:col-span-4", "@2xl:col-span-6"],
      ["Teammate battles", "@5xl:col-span-6", "@2xl:col-span-6"], ["Sector times", "@5xl:col-span-6", "@2xl:col-span-12"],
    ];
    for (const [title, wide, narrow] of spans) expect(span(title), title).toHaveClass(wide, narrow);
  });

  it("names the highlighted drivers above the charts and clears them", async () => {
    stubApi(routes);
    renderApp("/?persona=fan&drivers=3,63", <LocationProbe />);

    expect(await screen.findByText("Highlighted: VER, RUS")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear the highlighted drivers" }));
    expect(screen.getByTestId("location")).not.toHaveTextContent("drivers=");
    expect(screen.queryByText(/^Highlighted:/)).toBeNull();
  });

  it("never points to a driver menu in the header", async () => {
    stubApi(routes);
    renderApp("/?persona=fan");
    await screen.findByRole("region", { name: "Key takeaways" });
    expect(document.body).not.toHaveTextContent(/header's driver menu|in the header/);
  });

  it("puts an Ask about this button on every card", async () => {
    stubApi(routes);
    renderApp("/?view=full&persona=fan");
    await screen.findByRole("region", { name: "Key takeaways" });

    for (const title of TITLES) {
      const card = await screen.findByRole("region", { name: title });
      const button = within(card).getByRole("button", { name: `Ask the assistant about ${title}` });
      expect(button).toHaveTextContent("Ask about this");
    }
  });

  it("asks about the result without the lap or drivers, as a standalone question", async () => {
    const { posted } = stubApi(routes);
    renderApp("/?view=full&persona=fan&drivers=3");
    const card = await screen.findByRole("region", { name: "Result" });
    await screen.findByRole("region", { name: "Race at this moment" });
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Race at this moment" }))
      .getByText(/Lap 30/)).toBeInTheDocument());

    await userEvent.click(within(card).getByRole("button", { name: "Ask the assistant about Result" }));

    await waitFor(() => expect(posted).toHaveLength(1));
    const body = posted[0] as Record<string, unknown>;
    expect(body).toMatchObject({ question: CARD_ASKS.result.question({}), card: "result" });
    for (const key of ["at_lap", "drivers", "history"]) expect(body).not.toHaveProperty(key);
  });

  it("asks about positions with the chosen drivers but not the lap", async () => {
    const { posted } = stubApi(routes);
    renderApp("/?persona=fan&drivers=3");
    const card = await screen.findByRole("region", { name: "Positions" });
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Race at this moment" }))
      .getByText(/Lap 30/)).toBeInTheDocument());

    await userEvent.click(within(card).getByRole("button", { name: "Ask the assistant about Positions" }));

    await waitFor(() => expect(posted).toHaveLength(1));
    const body = posted[0] as Record<string, unknown>;
    expect(body).toMatchObject({ question: CARD_ASKS.positions.question({}), card: "positions", drivers: [3] });
    expect(body).not.toHaveProperty("at_lap");
  });
});
