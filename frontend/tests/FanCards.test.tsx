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
    renderApp("/", <LocationProbe />);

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
    renderApp("/");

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
    renderApp("/");

    const card = await screen.findByRole("region", { name: "Highlights" });
    expect(await within(card).findByText("1:44.916")).toBeInTheDocument();
    expect(within(card).queryByText("Top speed")).not.toBeInTheDocument();
  });
});
