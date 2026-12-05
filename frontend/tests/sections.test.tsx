import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

const sections = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

describe("every page is built from numbered sections", () => {
  it.each([
    ["/driver?session=11377&drivers=3", "Max Verstappen", ["Max Verstappen", "Every lap of the race", "Inside the lap on screen"]],
    ["/anomalies?session=11377", "What the detector flagged", ["What the detector flagged"]],
    ["/replay?session=11377", "Data as it arrives", ["Data as it arrives", "Where the replay is", "Telemetry as it streamed"]],
    ["/admin?session=11377", "Run the replay", ["Run the replay"]],
  ])("%s", async (path, first, all) => {
    stubApi(routes);
    renderApp(path);
    await screen.findByRole("region", { name: first });
    expect(sections()).toEqual(all);
  });
});
