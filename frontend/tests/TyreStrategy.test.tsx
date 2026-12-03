import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { PreferencesProvider } from "../src/state/preferences";
import { describe, expect, it } from "vitest";

import { TyreStrategyCard } from "../src/components/overview/TyreStrategyCard";
import type { RaceProgress } from "../src/api/types";
import * as fx from "./api-fixtures";
import { stubApi } from "./helpers";

function renderCard(progress: unknown = fx.raceProgress, state: unknown = fx.raceState30, path = "/?view=full") {
  stubApi({
    "/api/sessions": fx.sessions,
    "/api/sessions/11377": fx.sessionDetail,
    "/api/sessions/11377/state": state,
    "/api/sessions/11377/race-progress": progress,
    "/api/replay/status": fx.replayStatus,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}><PreferencesProvider><TyreStrategyCard /></PreferencesProvider></MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("TyreStrategyCard", () => {
  it("draws each car's stints in order", async () => {
    renderCard();
    expect(await screen.findByRole("img", { name: "RUS: Medium laps 1–31, Soft laps 32–51" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "HAD: Soft laps 1–31, Medium laps 32–51" })).toBeInTheDocument();
  });

  it("ends a retired car's bar at its last lap", async () => {
    renderCard();
    const row = await screen.findByRole("img", { name: /^STR: /i });
    expect(row).toHaveAccessibleName(/^STR: .* laps 1–7 · OUT$/);
  });

  it("drops a stint that starts after the laps stored so far", async () => {
    // A replay in progress: RUS has only reached lap 20, but the stint list already names the lap-32 stop.
    const progress: RaceProgress = {
      ...fx.raceProgress,
      drivers: fx.raceProgress.drivers.map((d) => (d.acronym === "RUS" ? { ...d, last_lap: 20, status: null } : d)),
    };
    renderCard(progress);
    expect(await screen.findByRole("img", { name: "RUS: Medium laps 1–20" })).toBeInTheDocument();
  });
});

describe("TyreStrategyCard in live mode", () => {
  it("ends every bar at the lap on screen and marks only the cars already out", async () => {
    renderCard(fx.raceProgress, { ...fx.raceState30, lap: 9 }, "/");
    expect(await screen.findByRole("img", { name: "RUS: Medium laps 1–9" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "ALB: Soft laps 1–9" })).toBeInTheDocument();  // retires on lap 30
    expect(screen.getByRole("img", { name: /^STR: .* laps 1–7 · OUT$/ })).toBeInTheDocument();
  });
});
