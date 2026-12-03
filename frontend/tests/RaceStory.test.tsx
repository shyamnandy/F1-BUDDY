import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi } from "./helpers";

const routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": [
    ...fx.drivers,
    { driver_number: 18, name_acronym: "STR", full_name: "Lance STROLL", broadcast_name: "L STROLL",
      team_name: "Aston Martin", team_colour: "229971", headshot_url: null },
  ],
  "/api/sessions/11377/story": fx.story,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

describe("RaceStoryCard", () => {
  it("lists the story and jumps to a moment's lap", async () => {
    stubApi(routes);
    renderApp("/?view=full", <LocationProbe />);

    const card = await screen.findByRole("region", { name: "Race story" });
    const moment = await within(card).findByRole("button", { name: /STR retires/ });
    expect(moment).toHaveTextContent("Lap 8");
    expect(moment).toHaveTextContent("After 7 laps");
    expect(moment).toHaveTextContent("Official");
    expect(within(card).getByRole("button", { name: /Race start/ })).toHaveTextContent("Derived from lap times");
    expect(within(card).getAllByRole("listitem")).toHaveLength(13);

    await userEvent.click(moment);

    expect(screen.getByTestId("location")).toHaveTextContent("lap=8");
    expect(screen.getByTestId("location")).toHaveTextContent("drivers=18");
  });

  it("marks the moment at the current lap", async () => {
    stubApi(routes);
    renderApp("/?lap=30");

    const card = await screen.findByRole("region", { name: "Race story" });
    const current = await within(card).findByRole("button", { name: /ALB retires/ });
    expect(current).toHaveAttribute("aria-current", "step");
    expect(within(card).getAllByRole("button").filter((b) => b.hasAttribute("aria-current"))).toHaveLength(1);
  });
});

describe("RaceStoryCard in live mode", () => {
  it("lists only the moments up to the lap on screen", async () => {
    stubApi({ ...routes, "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 } });
    renderApp("/");

    const card = await screen.findByRole("region", { name: "Race story" });
    await within(card).findByRole("button", { name: /STR retires/ });
    expect(within(card).getAllByRole("listitem")).toHaveLength(2);  // the start and STR, nothing later
    expect(within(card).queryByRole("button", { name: /RUS wins/ })).toBeNull();
  });
});
