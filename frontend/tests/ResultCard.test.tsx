import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { renderApp, stubApi } from "./helpers";

// The full race view: in Live mode before the flag this card is locked (tests/FanCards.test.tsx).
const FULL = "/?view=full";

const routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/takeaways": fx.takeawaysFan,
  "/api/sessions/11377/results": fx.results,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

describe("ResultCard", () => {
  it("shows the podium with gaps", async () => {
    stubApi(routes);
    renderApp(FULL);

    const podium = await screen.findByRole("list", { name: "Podium" });
    const items = within(podium).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("RUS");
    expect(items[0]).toHaveTextContent("George RUSSELL");
    expect(items[0]).toHaveTextContent("Winner");
    expect(items[1]).toHaveTextContent("+0.196");
    expect(items[2]).toHaveTextContent("+10.704");
    expect(within(screen.getByRole("region", { name: "Result" })).getByText("Official")).toBeInTheDocument();
  });

  it("expands the full classification with retirements", async () => {
    stubApi(routes);
    renderApp(FULL);

    await userEvent.click(await screen.findByRole("button", { name: "Full classification" }));

    const table = screen.getByRole("table", { name: "Full classification" });
    expect(within(table).getAllByRole("row")).toHaveLength(23);  // header + 22 cars
    const bot = within(table).getByRole("row", { name: /BOT/ });
    expect(bot).toHaveTextContent("16");
    expect(bot).toHaveTextContent("DNF");
    expect(within(table).getByRole("row", { name: /NOR/ })).toHaveTextContent("—");  // unclassified: no position
  });

  it("explains a missing classification", async () => {
    stubApi({ ...routes, "/api/sessions/11377/results": [] });
    renderApp(FULL);

    const card = await screen.findByRole("region", { name: "Result" });
    expect(await within(card).findByText("The official classification isn't published yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Full classification" })).toBeNull();
  });
});
