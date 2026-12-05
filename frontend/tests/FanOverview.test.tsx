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
  it("tells the race in numbered sections, closing with Buddy's read", async () => {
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

    await screen.findByRole("region", { name: "Where everyone stands" });
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent))
      .toEqual(["Where everyone stands", "The race, lap by lap", "Tyres, teammates and sectors", "What the data says"]);
    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent ?? "");
    const wanted = ["Running order", "Gap", "Positions", "Race story", "Highlights", "Result",
      "Tyre strategy", "Teammate battles", "Sector times", "Key takeaways"];
    const order = wanted.map((w) => headings.findIndex((h) => h.startsWith(w)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("opens with the race in figures, and Buddy's read brings up the assistant", async () => {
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

    const now = await screen.findByRole("region", { name: "Where everyone stands" });
    expect(await within(now).findByText("Gap, first to second")).toBeInTheDocument();
    expect(now).toHaveTextContent("11.5 s");
    await userEvent.click(screen.getByRole("button", { name: "Ask Buddy about this race" }));
    expect(screen.getByRole("dialog", { name: "Assistant" })).toBeInTheDocument();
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
    await waitFor(() => expect(screen.getByRole("region", { name: "Race at this moment" }))
      .toHaveTextContent(/Lap 30/));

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
    await waitFor(() => expect(screen.getByRole("region", { name: "Race at this moment" }))
      .toHaveTextContent(/Lap 30/));

    await userEvent.click(within(card).getByRole("button", { name: "Ask the assistant about Positions" }));

    await waitFor(() => expect(posted).toHaveLength(1));
    const body = posted[0] as Record<string, unknown>;
    expect(body).toMatchObject({ question: CARD_ASKS.positions.question({}), card: "positions", drivers: [3] });
    expect(body).not.toHaveProperty("at_lap");
  });
});
