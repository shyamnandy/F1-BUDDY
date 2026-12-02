import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { renderApp, stubApi } from "./helpers";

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
    const wanted = ["Key takeaways", "Result", "Race story", "Running order", "Positions", "Gap",
      "Highlights", "Tyre strategy", "Teammate battles", "Sector times"];
    const order = wanted.map((w) => headings.findIndex((h) => h.startsWith(w)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
