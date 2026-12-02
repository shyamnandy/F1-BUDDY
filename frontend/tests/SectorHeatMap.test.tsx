import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { PreferencesProvider } from "../src/state/preferences";
import { describe, expect, it } from "vitest";

import { SectorHeatMap } from "../src/components/overview/SectorHeatMap";
import type { Sectors } from "../src/api/types";
import * as fx from "./api-fixtures";
import { stubApi } from "./helpers";

function renderMap(sectors: unknown = fx.sectors) {
  stubApi({
    "/api/sessions": fx.sessions,
    "/api/sessions/11377": fx.sessionDetail,
    "/api/sessions/11377/state": fx.raceState30,
    "/api/sessions/11377/sectors": sectors,
    "/api/replay/status": fx.replayStatus,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter><PreferencesProvider><SectorHeatMap /></PreferencesProvider></MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SectorHeatMap", () => {
  it("marks the fastest sector times", async () => {
    renderMap();
    const table = await screen.findByRole("table", { name: /sector/i });
    const rus = within(table).getByRole("row", { name: /^RUS/ });
    const law = within(table).getByRole("row", { name: /^LAW/ });
    const ver = within(table).getByRole("row", { name: /^VER/ });
    expect(within(rus).getAllByRole("cell")[0]).toHaveTextContent(/37\.056.*Fastest/);
    expect(within(law).getAllByRole("cell")[2]).toHaveTextContent(/24\.346.*Fastest/);
    expect(within(ver).queryByText("Fastest")).toBeNull();
  });

  it("shows top speeds", async () => {
    renderMap();
    const law = within(await screen.findByRole("table", { name: /sector/i })).getByRole("row", { name: /^LAW/ });
    expect(law).toHaveTextContent("349");
  });

  it("adds median rows on request and says where the numbers come from", async () => {
    renderMap();
    const table = await screen.findByRole("table", { name: /sector/i });
    expect(within(table).queryByText("38.174")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Show medians" }));
    expect(within(table).getByText("38.174")).toBeInTheDocument();
    expect(screen.getByText("Official")).toBeInTheDocument();
  });

  it("tells a 0.3 s deficit from the best even with a slow outlier in the field", async () => {
    const car = (n: number, acronym: string, s1: number, laps = 42) => ({
      driver_number: n, acronym, team_colour: null, laps_used: laps, best: [s1, 40, 25], median: [s1, 40, 25],
      top_speed_kmh: 330,
    });
    const field: Sectors = {
      ...fx.sectors,
      field_best: [{ sector: 1, time_s: 37, driver_number: 1, acronym: "AAA" }],
      drivers: [car(1, "AAA", 37), car(2, "BBB", 37.3), car(3, "CCC", 37.6), car(4, "DDD", 38), car(5, "EEE", 38.5),
        car(6, "OUT", 60, 7)],
    };
    renderMap(field);
    const table = await screen.findByRole("table", { name: /sector/i });
    const step = (name: string) => within(within(table).getByRole("row", { name: new RegExp(`^${name}`) }))
      .getAllByRole("cell")[0].getAttribute("data-heat");
    expect(step("AAA")).toBe("0");
    expect(Number(step("BBB"))).toBeGreaterThanOrEqual(1);
    expect(Number(step("EEE"))).toBeGreaterThan(Number(step("BBB")));
    expect(step("OUT")).toBe("4");
  });
});
