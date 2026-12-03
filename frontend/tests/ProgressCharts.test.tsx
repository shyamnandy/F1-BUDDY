import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { PreferencesProvider } from "../src/state/preferences";
import { describe, expect, it } from "vitest";

import { GapChart } from "../src/components/overview/GapChart";
import { PositionChart } from "../src/components/overview/PositionChart";
import * as fx from "./api-fixtures";
import { stubApi } from "./helpers";

const routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/race-progress": fx.raceProgress,
  "/api/replay/status": fx.replayStatus,
};

function renderAt(path: string, ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}><PreferencesProvider>{ui}</PreferencesProvider></MemoryRouter>
    </QueryClientProvider>,
  );
}

const legendOf = async () => {
  const legend = await screen.findByRole("list", { name: "Drivers shown" });
  return within(legend).getAllByRole("listitem").map((li) => li.textContent);
};

describe("PositionChart", () => {
  it("shows the top five when nobody is selected", async () => {
    stubApi(routes);
    renderAt("/?view=full", <PositionChart />);

    expect(await legendOf()).toEqual(["RUS", "VER", "HAD", "LEC", "ANT"]);
    expect(screen.getByRole("img", { name: "Positions lap by lap" })).toBeInTheDocument();
  });

  it("emphasises the selected drivers", async () => {
    stubApi(routes);
    renderAt("/?drivers=81,12", <PositionChart />);

    expect(await legendOf()).toEqual(["PIA", "ANT"]);
  });

  it("ends a retired car's line at its last lap", async () => {
    stubApi(routes);
    renderAt("/?drivers=18,63", <PositionChart />);

    expect(await legendOf()).toEqual(["STR OUT", "RUS"]);
    const table = screen.getByRole("table", { name: "Positions lap by lap" });
    const column = within(table).getAllByRole("columnheader").findIndex((h) => h.textContent === "STR");
    const drawn = within(table).getAllByRole("row").slice(1)
      .filter((r) => within(r).getAllByRole("cell")[column - 1].textContent !== "—");
    expect(drawn).toHaveLength(7);  // laps 1 to 7, nothing after
  });

  it("offers the chart as a table", async () => {
    stubApi(routes);
    renderAt("/", <PositionChart />);

    await legendOf();
    expect(screen.getByText("Show as table")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Positions lap by lap" })).toBeInTheDocument();
  });

  it("carries each lap's position in the table", async () => {
    stubApi(routes);
    renderAt("/?drivers=81,12", <PositionChart />);

    await legendOf();
    const table = screen.getByRole("table", { name: "Positions lap by lap" });
    const heads = within(table).getAllByRole("columnheader").map((h) => h.textContent);
    expect(heads).toEqual(["Lap", "PIA", "ANT"]);
    const lap30 = within(table).getByRole("row", { name: /^Lap 30/ });
    expect(within(lap30).getAllByRole("cell")[0]).toHaveTextContent("P2");  // PIA
  });
});

describe("GapChart", () => {
  it("names the chart, shows the emphasised drivers and offers a table", async () => {
    stubApi(routes);
    renderAt("/?drivers=3,6&view=full", <GapChart />);

    expect(await legendOf()).toEqual(["VER", "HAD"]);
    expect(screen.getByRole("img", { name: "Gap to the leader" })).toBeInTheDocument();
    expect(screen.getByText("Show as table")).toBeInTheDocument();
    const last = screen.getByRole("row", { name: /^Lap 51/ });
    expect(last).toHaveTextContent("+10.798");  // HAD on the last lap
  });

  it("carries each lap's gap in the table", async () => {
    stubApi(routes);
    renderAt("/?drivers=81", <GapChart />);

    await legendOf();
    const lap30 = screen.getByRole("row", { name: /^Lap 30/ });
    expect(within(lap30).getAllByRole("cell")[0]).toHaveTextContent("+11.548");
  });
});

describe("the progress charts in live mode", () => {
  const live = { ...routes, "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 } };
  const tableLaps = (name: string) => within(screen.getByRole("table", { name })).getAllByRole("row").slice(1)
    .map((r) => Number(/^Lap (\d+)/.exec(r.textContent ?? "")?.[1]));

  it("draws the positions only up to the lap on screen", async () => {
    stubApi(live);
    renderAt("/?drivers=81,12", <PositionChart />);

    await legendOf();
    const laps = tableLaps("Positions lap by lap");
    expect(laps.length).toBeGreaterThan(0);
    expect(Math.max(...laps)).toBeLessThanOrEqual(9);
  });

  it("draws the gaps only up to the lap on screen", async () => {
    stubApi(live);
    renderAt("/?drivers=81,12", <GapChart />);

    await legendOf();
    const laps = tableLaps("Gap to the leader");
    expect(laps.length).toBeGreaterThan(0);
    expect(Math.max(...laps)).toBeLessThanOrEqual(9);
  });

  it("draws the whole race in the full race view", async () => {
    stubApi(live);
    renderAt("/?drivers=81,12&view=full", <PositionChart />);

    await legendOf();
    expect(Math.max(...tableLaps("Positions lap by lap"))).toBeGreaterThan(9);
  });
});
