import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

const baseRoutes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};
const routes: Routes = { ...baseRoutes, "/api/anomalies": fx.anomalyList };

const run = fx.anomalyList.latest_run!;
const card = async (name: string) => within((await screen.findByRole("heading", { name })).closest("section")!);

describe("Anomalies page", () => {
  it("lists the anomalies under the run's own line", async () => {
    stubApi(routes);
    renderApp("/anomalies");
    const list = await card("Anomalies");
    expect(await list.findByText("Detection run 1 Dec 2026 · 102 laps of 2 drivers · method version robust-z-1"))
      .toBeInTheDocument();
    const row = within(await list.findByRole("row", { name: /Speed deficit/ }));
    expect(row.getByText("High")).toBeInTheDocument();
    expect(row.getByText("182.4 km/h vs 204.8 km/h")).toBeInTheDocument();
    expect(row.getByText("4.7")).toBeInTheDocument();
    expect(row.getByText(/VER was 22\.4 km\/h slower/)).toBeInTheDocument();
    const link = row.getByRole("link", { name: /VER.*Lap 27/ });
    expect(link.getAttribute("href")).toMatch(new RegExp(`^/anomalies/${fx.anomalyItem.anomaly_id}`));
    expect(list.getByText("Showing 1–1 of 1")).toBeInTheDocument();
  });

  it("toggling High sets sev, drops the page and asks for it", async () => {
    const { calls } = stubApi(routes);
    renderApp("/anomalies?page=2", <LocationProbe />);
    const filters = await card("Filter anomalies");
    await userEvent.click(await filters.findByRole("button", { name: "High" }));
    const search = screen.getByTestId("location").textContent!;
    expect(search).toContain("sev=high");
    expect(search).not.toContain("page");
    await waitFor(() => expect(calls.some((c) => c.startsWith("/api/anomalies") && c.includes("severity=high"))).toBe(true));
    expect(filters.getByRole("button", { name: "High" })).toHaveAttribute("aria-pressed", "true");
  });

  it("sets the type, driver, lap and order in the link", async () => {
    stubApi(routes);
    renderApp("/anomalies", <LocationProbe />);
    const filters = await card("Filter anomalies");
    await userEvent.click(await filters.findByRole("button", { name: "Speed deficit" }));
    await userEvent.selectOptions(filters.getByLabelText("Driver"), "3");
    await userEvent.click(filters.getByRole("radio", { name: "Strongest first" }));
    const search = screen.getByTestId("location").textContent!;
    expect(search).toContain("types=speed_deficit");
    expect(search).toContain("adriver=3");
    expect(search).toContain("order=severity");
    await userEvent.click(filters.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByTestId("location").textContent).toBe("");
  });

  it("pages with Next and Previous", async () => {
    const { calls } = stubApi({
      ...baseRoutes,
      "/api/anomalies": (_b: unknown, url: URL) => Promise.resolve(new Response(JSON.stringify({
        ...fx.anomalyList, total: 60, limit: 25, offset: Number(url.searchParams.get("offset")),
      }), { status: 200 })),
    });
    renderApp("/anomalies", <LocationProbe />);
    const list = await card("Anomalies");
    expect(await list.findByText("Showing 1–1 of 60")).toBeInTheDocument();
    expect(list.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(list.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("location").textContent).toContain("page=2");
    await waitFor(() => expect(calls.some((c) => c.includes("offset=25"))).toBe(true));
    expect(await list.findByText("Showing 26–26 of 60")).toBeInTheDocument();
  });

  it("says detection hasn't run, with a link to the Admin page", async () => {
    stubApi({ ...routes, "/api/anomalies": fx.anomalyListEmpty });
    renderApp("/anomalies");
    expect(await screen.findByText(/Anomaly detection hasn't run for this session yet\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Admin page" }).getAttribute("href")).toMatch(/^\/admin/);
  });

  it("shows a failed latest run and the last completed run's rows", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyList, latest_run: { ...run, status: "FAILED", error: "boom" } } });
    renderApp("/anomalies");
    const list = await card("Anomalies");
    expect(await list.findByText("The latest detection run failed: boom. Showing the last completed run."))
      .toBeInTheDocument();
    expect(list.getByRole("row", { name: /Speed deficit/ })).toBeInTheDocument();
  });

  it("says when a failed run left nothing to show", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyListEmpty, latest_run: { ...run, status: "FAILED", error: "boom" } } });
    renderApp("/anomalies");
    expect(await screen.findByText("The latest detection run failed: boom. No results yet.")).toBeInTheDocument();
  });

  it("says a run is in progress", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyList, latest_run: { ...run, status: "RUNNING", finished_at: null } } });
    renderApp("/anomalies");
    expect(await screen.findByText("A detection run is in progress; results refresh when it finishes."))
      .toBeInTheDocument();
  });

  it("explains an empty result, with and without filters", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyList, total: 0, items: [] } });
    renderApp("/anomalies?sev=low");
    expect(await screen.findByText("No anomalies match these filters.")).toBeInTheDocument();
  });

  it("says the detector found nothing when no filter is set", async () => {
    stubApi({ ...routes, "/api/anomalies": { ...fx.anomalyList, total: 0, items: [] } });
    renderApp("/anomalies");
    expect(await screen.findByText("The detector found no anomalies in this race.")).toBeInTheDocument();
  });

  it("shows a loading placeholder while the list is on its way", async () => {
    stubApi({ ...routes, "/api/anomalies": () => new Promise<Response>(() => {}) });
    renderApp("/anomalies");
    expect(await screen.findByRole("status", { name: "Loading the anomalies" })).toBeInTheDocument();
  });

  it("gives an API error no retry", async () => {
    stubApi({
      ...routes,
      "/api/anomalies": () => Promise.resolve(new Response(JSON.stringify(
        { error: { code: "invalid_request", message: "Bad filter.", details: null } }), { status: 422 })),
    });
    renderApp("/anomalies");
    expect(await screen.findByText("Bad filter.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("offers a retry when the connection is lost", async () => {
    stubApi({ ...routes, "/api/anomalies": () => Promise.reject(new TypeError("Failed to fetch")) });
    renderApp("/anomalies");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("keeps the rows and says so when a refresh fails", async () => {
    let calls = 0;
    stubApi({
      ...routes,
      "/api/anomalies": () => {
        calls += 1;
        return calls === 1
          ? Promise.resolve(new Response(JSON.stringify(
            { ...fx.anomalyList, latest_run: { ...run, status: "RUNNING", finished_at: null } }), { status: 200 }))
          : Promise.reject(new TypeError("Failed to fetch"));  // the poll while the run is in progress
      },
    });
    renderApp("/anomalies");
    const list = await card("Anomalies");
    expect(await list.findByRole("row", { name: /Speed deficit/ })).toBeInTheDocument();
    expect(await list.findByText("Couldn't refresh the list; showing the last results.", {}, { timeout: 8000 }))
      .toBeInTheDocument();
    expect(list.getByRole("row", { name: /Speed deficit/ })).toBeInTheDocument();
  }, 12000);
});
