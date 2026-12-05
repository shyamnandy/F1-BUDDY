import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/telemetry": fx.telemetry,
};

const card = async (name: string) => within((await screen.findByRole("heading", { name })).closest("section")!);

describe("Replay page", () => {
  it("links to the Admin page to start a replay while none is running", async () => {
    stubApi(routes);
    renderApp("/replay?view=full");
    const status = await card("Replay status");
    const start = await status.findByRole("link", { name: "Start a replay" });
    expect(start).toHaveAttribute("href", "/admin?view=full");
  });

  it("offers to resume or restart a replay that stopped before the flag", async () => {
    stubApi({ ...routes, "/api/replay/status": { ...fx.replayStatus, run: { ...fx.replayStatus.run, status: "INTERRUPTED" } } });
    renderApp("/replay");
    const status = await card("Replay status");
    expect(await status.findByRole("link", { name: "Resume or restart" })).toHaveAttribute("href", "/admin");
  });

  it("offers no start while a replay is running", async () => {
    stubApi({ ...routes, "/api/replay/status": fx.replayStatusRunning });
    renderApp("/replay");
    const status = await card("Replay status");
    await status.findByText("Running");
    expect(status.queryByRole("link", { name: /Start a replay|Resume or restart/ })).toBeNull();
  });

  it("says the data is a historical replay", async () => {
    stubApi(routes);
    renderApp("/replay");
    const status = await card("Replay status");
    expect(await status.findByText("Historical replay, not live data. Races are replayed from recorded OpenF1 data."))
      .toBeInTheDocument();
    expect(status.getByText("HISTORICAL REPLAY")).toBeInTheDocument();
  });

  it("shows a running replay with its speed and persisted rows", async () => {
    stubApi({ ...routes, "/api/replay/status": fx.replayStatusRunning });
    renderApp("/replay");
    const status = await card("Replay status");
    expect(await status.findByText("Running")).toBeInTheDocument();
    expect(status.getByText("×1.0")).toBeInTheDocument();
    expect(status.getByText("2,100")).toBeInTheDocument();  // events published
    const persisted = within(status.getByRole("region", { name: "Persisted" }));
    expect(persisted.getAllByText("1,998").length).toBeGreaterThan(0);  // inserted
    expect(persisted.getByText("Duplicates").closest("div")).toHaveTextContent(/^Duplicates2$/);
    expect(within(status.getByRole("region", { name: "Producer" })).getByText("Online")).toBeInTheDocument();
    expect(status.getByText("2026 Baku · Race")).toBeInTheDocument();
  });

  it("says so when no replay has run", async () => {
    stubApi({ ...routes, "/api/replay/status": { ...fx.replayStatus, run: null, checkpoint: null, progress: null,
      replay_clock: null } });
    renderApp("/replay");
    expect(await screen.findByText("No replay has run yet.")).toBeInTheDocument();
  });

  it("charts the telemetry of the first driver at the lap", async () => {
    stubApi(routes);
    renderApp("/replay?drivers=3&lap=28");
    const figure = await screen.findByRole("figure",
      { name: "Telemetry for VER, lap 28: speed, RPM, throttle, brake and gear" });
    expect(figure).toBeInTheDocument();
    expect(await screen.findByText("DRS isn't used in 2026, so it isn't shown.")).toBeInTheDocument();
  });

  it("says 'reading' for a single placeholder", async () => {
    stubApi({ ...routes, "/api/telemetry": { ...fx.telemetry, placeholder_samples: 1 } });
    renderApp("/replay?drivers=3&lap=28");
    expect(await screen.findByText("1 placeholder reading is shown as a gap.")).toBeInTheDocument();
  });

  it("notes placeholder readings and downsampling", async () => {
    stubApi({ ...routes, "/api/telemetry": { ...fx.telemetry, placeholder_samples: 4, downsampled: true,
      total_points: 5000 } });  // the fixture's 3 points stand in for the 2,000 the API sends
    renderApp("/replay?drivers=3&lap=28");
    expect(await screen.findByText("4 placeholder readings are shown as gaps.")).toBeInTheDocument();
    expect(screen.getByText("Downsampled to 3 of 5,000 samples.")).toBeInTheDocument();
  });

  it("asks only up to the replay clock while following a run", async () => {
    const { calls } = stubApi({ ...routes, "/api/replay/status": fx.replayStatusRunning });
    renderApp("/replay?drivers=3");
    await screen.findByRole("figure", { name: /Telemetry for VER/ });
    expect(calls.some((c) => c.startsWith("/api/telemetry") && c.includes("until="))).toBe(true);
  });

  it("asks for a driver when none is chosen", async () => {
    stubApi(routes);
    renderApp("/replay?session=11377&lap=30");
    expect(await screen.findByText(/to see their telemetry\./)).toHaveTextContent(
      "Choose a driver on the Driver page to see their telemetry.");
    const link = screen.getByRole("link", { name: "Driver page" });
    expect(link.getAttribute("href")).toBe("/driver?session=11377&lap=30");
  });
});
