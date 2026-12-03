import { screen, waitFor, within } from "@testing-library/react";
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
    { driver_number: 31, name_acronym: "OCO", full_name: "Esteban OCON", broadcast_name: "E OCON",
      team_name: "Haas F1 Team", team_colour: "B6BABD", headshot_url: null },
    { driver_number: 87, name_acronym: "BEA", full_name: "Oliver BEARMAN", broadcast_name: "O BEARMAN",
      team_name: "Haas F1 Team", team_colour: "B6BABD", headshot_url: null },
  ],
  "/api/sessions/11377/story": fx.story,
  "/api/sessions/11377/sectors": fx.sectors,
  "/api/sessions/11377/takeaways": fx.takeawaysFan,
  "/api/sessions/11377/results": fx.results,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

describe("TeammateBattlesCard", () => {
  it("pairs teammates closest first", async () => {
    stubApi(routes);
    renderApp("/?view=full", <LocationProbe />);

    const card = await screen.findByRole("region", { name: "Teammate battles" });
    const rows = await within(card).findAllByRole("button", { name: /^(?!Ask the assistant)/ });
    expect(rows[0]).toHaveTextContent("OCO");
    expect(rows[0]).toHaveTextContent("BEA");
    expect(rows[0]).toHaveTextContent("0.740 s apart");
    expect(within(card).getByRole("button", { name: /Alpine.*Both retired/ })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: /Aston Martin.*Both retired/ })).toBeInTheDocument();
    const cadillac = within(card).getByRole("button", { name: /Cadillac.*BOT retired/ });
    expect(cadillac).toHaveTextContent("BOT P16");  // as the Result card lists it

    await userEvent.click(rows[0]);
    expect(screen.getByTestId("location")).toHaveTextContent("drivers=31,87");
  });
});

describe("HighlightsCard", () => {
  it("shows the three highlights", async () => {
    stubApi(routes);
    renderApp("/?view=full");

    const card = await screen.findByRole("region", { name: "Highlights" });
    expect(await within(card).findByText("1:44.916")).toBeInTheDocument();
    expect(within(card).getByText("RUS · lap 49")).toBeInTheDocument();
    expect(within(card).getByText("349 km/h")).toBeInTheDocument();
    expect(within(card).getByText("LAW")).toBeInTheDocument();
    expect(within(card).getByText("+12 places")).toBeInTheDocument();
    expect(within(card).getByText("ANT")).toBeInTheDocument();
    expect(within(card).getByText("Official")).toBeInTheDocument();  // the top speed
    expect(within(card).getAllByText("Derived from lap times")).toHaveLength(2);
  });

  it("hides a tile whose data is missing", async () => {
    stubApi({ ...routes, "/api/sessions/11377/sectors": { ...fx.sectors, drivers: [] } });
    renderApp("/?view=full");

    const card = await screen.findByRole("region", { name: "Highlights" });
    expect(await within(card).findByText("1:44.916")).toBeInTheDocument();
    expect(within(card).queryByText("Top speed")).not.toBeInTheDocument();
  });
});

const LOCKED = "Revealed at the chequered flag";
// Lap 9 of 51: the Haas pair runs P8 and P11, 4.5 s apart; STR is already out.
const lap9 = {
  ...fx.raceState30, lap: 9,
  order: [
    { ...fx.raceState30.order[0], position: 8, driver_number: 31, acronym: "OCO", team_name: "Haas F1 Team",
      team_colour: "B6BABD", behind_leader_s: 20.5, laps_completed: 9 },
    { ...fx.raceState30.order[0], position: 11, driver_number: 87, acronym: "BEA", team_name: "Haas F1 Team",
      team_colour: "B6BABD", behind_leader_s: 25.0, laps_completed: 9 },
  ],
};

describe("the fan cards in live mode (lap 9 of 51)", () => {
  it("locks the result, the takeaways and the highlights and never asks for them", async () => {
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/state": lap9 });
    renderApp("/");

    for (const name of ["Result", "Key takeaways", "Highlights"]) {
      expect(await screen.findByRole("region", { name })).toHaveTextContent(LOCKED);
    }
    expect(calls.some((c) => c.includes("/results") || c.includes("/takeaways"))).toBe(false);
  });

  it("pairs teammates by their places at the lap, not by the result", async () => {
    stubApi({ ...routes, "/api/sessions/11377/state": lap9 });
    renderApp("/");

    const card = await screen.findByRole("region", { name: "Teammate battles" });
    const rows = await within(card).findAllByRole("button", { name: /^(?!Ask the assistant)/ });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("OCO P8");
    expect(rows[0]).toHaveTextContent("BEA P11");
    expect(rows[0]).toHaveTextContent("4.500 s apart");
  });

  it("asks for the sector times up to the lap", async () => {
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/state": lap9 });
    renderApp("/");

    await screen.findByRole("region", { name: "Sector times" });
    await waitFor(() => expect(calls).toContain("/api/sessions/11377/sectors?up_to_lap=9"));
  });

  it("shows everything, unlocked and uncut, in the full race view", async () => {
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/state": lap9 });
    renderApp("/?view=full");

    const card = await screen.findByRole("region", { name: "Highlights" });
    expect(await within(card).findByText("1:44.916")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Result" })).not.toHaveTextContent(LOCKED);
    expect(calls.some((c) => c.includes("up_to_lap"))).toBe(false);
  });
});
