import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/takeaways": fx.takeawaysFan,
  "/api/sessions/11377/pace": fx.pace,
  "/api/anomalies": fx.anomalyList,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

const PATH = "/?persona=engineer&race=x";
const card = async (name: string) => within((await screen.findByRole("heading", { name })).closest("section")!);

// The slower car is listed first (official order), so sorting by median swaps the rows.
const slowFirst = {
  ...fx.pace,
  drivers: [
    { ...fx.pace.drivers[1], rank: 2 },
    { ...fx.pace.drivers[0], rank: 1 },
  ],
};

const failedRun = { ...fx.anomalyList.latest_run, status: "FAILED", finished_at: null, error: "boom" };
const runningRun = { ...fx.anomalyList.latest_run, status: "RUNNING", finished_at: null };

describe("Engineer overview", () => {
  it("shows the four engineer cards in place of the pipeline status", async () => {
    stubApi(routes);
    renderApp(PATH);
    for (const name of ["Data at a glance", "Race pace", "Strongest anomalies", "Data trust", "Running order"]) {
      expect(await screen.findByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("heading", { name: "Pipeline status" })).toBeNull();
  });

  it("summarises the data in four tiles", async () => {
    stubApi(routes);
    renderApp(PATH);
    const kpis = await card("Data at a glance");
    expect(await kpis.findByText("78 of 102")).toBeInTheDocument();
    expect(kpis.getByText("76% of laps analysed")).toBeInTheDocument();
    expect(kpis.getByText("2 Safety Cars")).toBeInTheDocument();
    expect(kpis.getByText("1 high · 2 medium · 3 low")).toBeInTheDocument();
    expect(kpis.getByText("533,742")).toBeInTheDocument();
    expect(kpis.getByText("Car data at about 3.7 Hz")).toBeInTheDocument();
  });

  it("says detection hasn't run in the anomalies tile", async () => {
    stubApi({ ...routes, "/api/anomalies": fx.anomalyListEmpty });
    renderApp(PATH);
    const kpis = await card("Data at a glance");
    expect(await kpis.findByText("Detection hasn't run")).toBeInTheDocument();
  });

  it("ranks the drivers and links each to the driver page", async () => {
    stubApi(routes);
    renderApp(PATH);
    const table = await screen.findByRole("table", { name: /race pace/i });
    const ver = within(table).getByRole("link", { name: "VER" });
    expect(ver.getAttribute("href")).toMatch(/^\/driver\?.*drivers=3/);
    expect(ver.getAttribute("href")).toContain("persona=engineer");
    const row = ver.closest("tr")!;
    expect(within(row).getByText("P1 of 2")).toBeInTheDocument();
    expect(within(row).getByText("Quickest")).toBeInTheDocument();
    expect(within(row).getByText("1:47.370")).toBeInTheDocument();
    expect(within(row).getByText("±0.300 s MAD")).toBeInTheDocument();
    expect(within(row).getByText("40 of 51")).toBeInTheDocument();
    expect(within(row).getByText("Safety Car ×8 · Pit in-lap ×1")).toBeInTheDocument();
    const rus = within(table).getByRole("link", { name: "RUS" }).closest("tr")!;
    expect(within(rus).getByText("+0.450 s")).toBeInTheDocument();
  });

  it("sorts by median on request", async () => {
    stubApi({ ...routes, "/api/sessions/11377/pace": slowFirst });
    renderApp(PATH);
    const table = await screen.findByRole("table", { name: /race pace/i });
    const order = () => within(table).getAllByRole("link").map((a) => a.textContent);
    expect(order()).toEqual(["RUS", "VER"]);

    await userEvent.click(screen.getByRole("button", { name: "Median" }));

    expect(order()).toEqual(["VER", "RUS"]);
    expect(screen.getByRole("columnheader", { name: "Median clean" })).toHaveAttribute("aria-sort", "ascending");
  });

  it("shows an unranked driver without a rank", async () => {
    const unranked = { ...fx.pace, drivers: [{ ...fx.pace.drivers[0], rank: null, behind_best_median_s: null }] };
    stubApi({ ...routes, "/api/sessions/11377/pace": unranked });
    renderApp(PATH);
    const row = (await screen.findByRole("link", { name: "VER" })).closest("tr")!;
    expect(within(row).getAllByText("—").length).toBeGreaterThan(0);
    expect(within(row).getByTitle("Fewer than 3 clean laps")).toBeInTheDocument();
  });

  it("selects a driver from the pace table", async () => {
    stubApi(routes);
    renderApp(PATH, <LocationProbe />);
    const table = await screen.findByRole("table", { name: /race pace/i });
    await userEvent.click(within(table).getByRole("button", { name: "Choose VER" }));
    expect(screen.getByTestId("location")).toHaveTextContent("drivers=3");
  });

  it("lists the strongest anomalies", async () => {
    stubApi(routes);
    renderApp(PATH);
    const list = await card("Strongest anomalies");
    const link = await list.findByRole("link", { name: /VER/ });
    expect(link).toHaveAttribute("href", expect.stringMatching(/^\/anomalies\/0f7c1d52/));
    expect(link).toHaveTextContent("High");
    expect(link).toHaveTextContent("Lap 27");
    expect(link).toHaveTextContent("Speed deficit");
    expect(link).toHaveTextContent("VER was 22.4 km/h slower than their own baseline through Turn 3 on lap 27.");
    expect(list.getByRole("link", { name: "All anomalies" })).toHaveAttribute("href", expect.stringMatching(/^\/anomalies/));
  });

  it("says detection hasn't run, and when it is running", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyListEmpty, latest_run: runningRun } });
    renderApp(PATH);
    const list = await card("Strongest anomalies");
    expect(await list.findByText("Detection hasn't run for this session yet.")).toBeInTheDocument();
    expect(list.getByText("A detection run is in progress.")).toBeInTheDocument();
  });

  it("keeps the last completed results when the latest run failed", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyList, latest_run: failedRun } });
    renderApp(PATH);
    const list = await card("Strongest anomalies");
    expect(await list.findByText("The latest detection run failed; showing the last completed run.")).toBeInTheDocument();
    expect(list.getByRole("link", { name: /VER/ })).toBeInTheDocument();
  });

  it("says when a completed run found nothing", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyList, total: 0, items: [] } });
    renderApp(PATH);
    const list = await card("Strongest anomalies");
    expect(await list.findByText("The detector found no anomalies in this race.")).toBeInTheDocument();
  });

  it("shows the pipeline rows and data provenance in the data trust card", async () => {
    stubApi(routes);
    renderApp(PATH);
    const trust = await card("Data trust");
    expect(await trust.findByText("Kafka broker")).toBeInTheDocument();
    expect(trust.getByText("Rows persisted")).toBeInTheDocument();
    expect(trust.getByText(/5,906/)).toBeInTheDocument();
    expect(trust.getByText("Failed messages")).toBeInTheDocument();
    expect(await trust.findByText("1 Dec 2026")).toBeInTheDocument();
    expect(trust.getByText(/official \(OpenF1\)/)).toBeInTheDocument();
  });

  it("gives every card an ask button", async () => {
    stubApi(routes);
    renderApp(PATH);
    await screen.findByRole("heading", { name: "Race pace" });
    for (const title of ["Data at a glance", "Race pace", "Strongest anomalies", "Data trust", "Key takeaways"]) {
      expect(await screen.findByRole("button", { name: `Ask the assistant about ${title}` })).toBeInTheDocument();
    }
  });

  it("says when the last detection can't be loaded, instead of a dash", async () => {
    stubApi({ ...routes, "/api/anomalies": () => Promise.resolve(new Response(JSON.stringify(
      { error: { code: "server_error", message: "Anomalies are unavailable.", details: null } }), { status: 500 })) });
    renderApp(PATH);
    const trust = await card("Data trust");
    expect(await trust.findByText("Anomalies are unavailable.")).toBeInTheDocument();
    expect(trust.queryByText("Last detection")).toBeNull();
    expect(trust.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("Data at a glance keeps its other tiles when the anomalies request fails", async () => {
    stubApi({ ...routes, "/api/anomalies": () => Promise.resolve(new Response(JSON.stringify(
      { error: { code: "server_error", message: "Anomalies are unavailable.", details: null } }), { status: 500 })) });
    renderApp(PATH);
    const kpis = await card("Data at a glance");
    expect(await kpis.findByText("78 of 102")).toBeInTheDocument();
    expect(kpis.getByText("533,742")).toBeInTheDocument();
    const tile = kpis.getByText("Anomalies").parentElement!.parentElement!;
    expect(within(tile).getByText("—")).toBeInTheDocument();
    expect(within(tile).getByText("Couldn't load")).toBeInTheDocument();
    expect(kpis.getByText("Some figures couldn't load.")).toBeInTheDocument();
    expect(kpis.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("Data at a glance shows one error and no retry when everything fails with 404", async () => {
    stubApi({ ...routes, "/api/sessions/11377/pace": undefined, "/api/sessions/11377": undefined, "/api/anomalies": undefined });
    renderApp(PATH);
    const kpis = await card("Data at a glance");
    expect(await kpis.findByRole("alert")).toHaveTextContent("Not found.");
    expect(kpis.getAllByRole("alert")).toHaveLength(1);
    expect(kpis.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("Data at a glance retries every failed source it can when all three fail (404 and 5xx mixed)", async () => {
    const down = () => Promise.resolve(new Response(JSON.stringify(
      { error: { code: "server_error", message: "Unavailable.", details: null } }), { status: 500 }));
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/pace": undefined, "/api/sessions/11377": down, "/api/anomalies": down });
    renderApp(PATH);
    const kpis = await card("Data at a glance");
    const retry = await kpis.findByRole("button", { name: "Try again" });
    const count = (prefix: string) => calls.filter((c) => c === prefix || c.startsWith(`${prefix}?`)).length;
    const before = [count("/api/sessions/11377"), count("/api/anomalies"), count("/api/sessions/11377/pace")];
    await userEvent.click(retry);
    await waitFor(() => {
      expect(count("/api/sessions/11377")).toBe(before[0] + 1);
      expect(count("/api/anomalies")).toBe(before[1] + 1);
    });
    expect(count("/api/sessions/11377/pace")).toBe(before[2]);
  });

  it("says Not run only when no detection run completed", async () => {
    stubApi({ ...routes, "/api/anomalies": fx.anomalyListEmpty });
    renderApp(PATH);
    const trust = await card("Data trust");
    expect(await trust.findByText("Not run")).toBeInTheDocument();
  });
});
