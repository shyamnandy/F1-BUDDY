import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { choose, LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

// Laps 1-8 as the fixture has them, then the analysed laps 27-29.
const driverLaps = [
  ...fx.classifiedLaps,
  ...[27, 28, 29].map((n) => ({ ...fx.classifiedLaps[1], lap_number: n })),
];

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": (_body: unknown, url: URL) =>
    json({ ...fx.raceState30, lap: Number(url.searchParams.get("lap") ?? 30) }),
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/pace": fx.pace,
  "/api/sessions/11377/laps": driverLaps,
  "/api/sessions/11377/race-progress": fx.raceProgress,
  "/api/sessions/11377/results": fx.results,
  "/api/analytics/lap-analysis": fx.lapAnalysis,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

const PATH = "/driver?drivers=3&lap=28";
const card = async (name: string) => within((await screen.findByRole("heading", { name })).closest("section")!);

describe("Driver page", () => {
  it("asks for a driver on a driver card, and puts the chosen one in the link", async () => {
    stubApi(routes);
    renderApp("/driver", <LocationProbe />);
    const select = await screen.findByRole("combobox", { name: "Driver" });

    await choose(select, "63 RUS");

    expect(screen.getByTestId("location")).toHaveTextContent("drivers=63");
    expect(await screen.findByRole("heading", { name: "Driver summary" })).toBeInTheDocument();
    // The card stays at the top to switch cars.
    expect(screen.getByRole("combobox", { name: "Driver" })).toHaveTextContent("63 RUS");
  });

  it("says when the car isn't in this session", async () => {
    stubApi(routes);
    renderApp("/driver?drivers=99");
    expect(await screen.findByText("Car 99 isn't in this session. Pick another.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Driver summary" })).toBeNull();
  });

  it("summarises the driver's race", async () => {
    stubApi(routes);
    renderApp(`${PATH}&view=full`);  // the result (Live mode has its own test)
    const summary = await card("Driver summary");
    expect(await summary.findByText("Max VERSTAPPEN")).toBeInTheDocument();
    expect(summary.getByText("Red Bull Racing")).toBeInTheDocument();
    expect(summary.getByText("P1 of 2 on median clean pace")).toBeInTheDocument();
    expect(summary.getByText(/1:47\.370/)).toBeInTheDocument();
    expect(summary.getByText("40 of 51")).toBeInTheDocument();
    expect(summary.getByText(/Laps 1–24/)).toBeInTheDocument();
    expect(await summary.findByText(/P2 · Finished/)).toBeInTheDocument();
  });

  it("links to the comparison when two cars are chosen", async () => {
    stubApi(routes);
    renderApp("/driver?drivers=3,63&lap=28");
    const link = await screen.findByRole("link", { name: "Compare with RUS" });
    expect(link.getAttribute("href")).toMatch(/^\/compare\?/);
    expect(link.getAttribute("href")).toContain("drivers=3,63");
  });

  it("lists the laps with the analysed one marked, and why the others were left out", async () => {
    stubApi(routes);
    renderApp(PATH);
    const laps = await card("Laps");
    const table = await laps.findByRole("table");
    const current = within(table).getAllByRole("row").filter((r) => r.getAttribute("aria-current") === "true");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("28");
    expect(within(table).getByText("Pit in-lap")).toBeInTheDocument();
    expect(within(table).getByText(/Safety Car/)).toBeInTheDocument();
  });

  it("moves the analysed lap when a lap is chosen in the table (Full race)", async () => {
    stubApi(routes);
    renderApp(`${PATH}&view=full`, <LocationProbe />);
    const laps = await card("Laps");
    await userEvent.click(await laps.findByRole("button", { name: "Lap 27" }));
    expect(screen.getByTestId("location")).toHaveTextContent("lap=27");
  });

  it("draws the lap times with a table view", async () => {
    stubApi(routes);
    renderApp(PATH);
    expect(await screen.findByRole("figure", { name: "Lap times for VER" })).toBeInTheDocument();
    expect(screen.getByText(/slow laps? \(pit stops, Safety Car\) (is|are) off the scale/)).toBeInTheDocument();
  });

  it("describes each stint, tyre wear in words", async () => {
    const quicker = { ...fx.pace, drivers: [{ ...fx.pace.drivers[0],
      stints: [{ ...fx.pace.drivers[0].stints[0], degradation_s_per_lap: -0.041 }, fx.pace.drivers[0].stints[1]] },
      fx.pace.drivers[1]] };
    stubApi({ ...routes, "/api/sessions/11377/pace": quicker });
    renderApp(PATH);
    const stints = await card("Stints");
    expect(await stints.findByText("0.041 s per lap quicker")).toBeInTheDocument();
    expect(stints.getByText("Laps 1–24")).toBeInTheDocument();
    expect(stints.getByText("—")).toBeInTheDocument();
    expect(stints.getByText(/fuel burn-off/)).toBeInTheDocument();
  });

  it("analyses the lap in detail", async () => {
    const { calls } = stubApi(routes);
    renderApp(PATH);
    expect(await screen.findByRole("heading", { name: "Lap 28 in detail" })).toBeInTheDocument();
    expect(await screen.findByRole("figure",
      { name: "Lap 28 in detail: speed, throttle, brake and gear over distance" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Turn 1" })).toBeInTheDocument();
    expect(screen.getByText("63%")).toBeInTheDocument();
    const figure = screen.getByRole("figure", { name: /Lap 28 in detail/ });
    const brake = within(figure).getAllByText("Brake")[0].parentElement;
    expect(brake).toHaveTextContent("%");
    expect(brake).not.toHaveTextContent("on/off");
    expect(calls).toContain("/api/analytics/lap-analysis?session_key=11377&driver_number=3&lap_number=28");
  });

  it("says the car has no such lap, without a retry", async () => {
    stubApi({ ...routes, "/api/analytics/lap-analysis": () =>
      json({ error: { code: "not_found", message: "No such lap.", details: null } }, 404) });
    renderApp(PATH);
    expect(await screen.findByText("VER has no lap 28 in the data.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("shows the API's message for a lap it cannot analyse", async () => {
    stubApi({ ...routes, "/api/analytics/lap-analysis": () =>
      json({ error: { code: "invalid", message: "Lap 28 has too little telemetry.", details: null } }, 422) });
    renderApp(PATH);
    expect(await screen.findByText("Lap 28 has too little telemetry.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("gives every card an ask button, and the lap analysis asks about its own lap", async () => {
    const { posted } = stubApi({ ...routes,
      "POST /api/ai/query/stream": async () => new Response(JSON.stringify(fx.aiAnswer), { status: 200,
        headers: { "Content-Type": "application/json" } }) });
    renderApp(PATH);
    for (const title of ["Driver summary", "Lap times", "Laps", "Stints"]) {
      expect(await screen.findByRole("button", { name: `Ask the assistant about ${title}` })).toBeInTheDocument();
    }
    await userEvent.click(await screen.findByRole("button", { name: "Ask the assistant about Lap analysis" }));
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({ card: "lap_analysis", laps: [28], drivers: [3] });
  });

  it("shows the official position whatever the status, and the sector times with units", async () => {
    const lapped = fx.results.map((r) => (r.driver_number === 3 ? { ...r, position: 14, status: "Lapped" } : r));
    stubApi({ ...routes, "/api/sessions/11377/results": lapped });
    renderApp(`${PATH}&view=full`);  // the result (Live mode has its own test)
    const summary = await card("Driver summary");
    expect(await summary.findByText("P14 · Lapped")).toBeInTheDocument();
    const laps = await card("Laps");
    expect((await laps.findAllByText("35.100")).length).toBeGreaterThan(0);
    expect(laps.getByRole("columnheader", { name: "S1 (s)" })).toBeInTheDocument();
  });

  it("says when the result can't be loaded", async () => {
    stubApi({ ...routes, "/api/sessions/11377/results": () =>
      json({ error: { code: "server_error", message: "No results.", details: null } }, 500) });
    renderApp(`${PATH}&view=full`);  // the result (Live mode has its own test)
    const summary = await card("Driver summary");
    expect(await summary.findByText("Couldn't load the result.")).toBeInTheDocument();
  });

  it("reports a failed race-state request instead of 'no completed laps', and keeps the Ask button", async () => {
    stubApi({ ...routes, "/api/sessions/11377/state": () =>
      json({ error: { code: "server_error", message: "The race state is unavailable.", details: null } }, 500) });
    renderApp("/driver?drivers=3");
    const analysis = await card("Lap analysis");
    expect((await screen.findAllByText("The race state is unavailable.")).length).toBeGreaterThan(0);
    expect(analysis.queryByText("No completed laps yet at this moment.")).toBeNull();
    expect(analysis.getByRole("button", { name: "Ask the assistant about Lap analysis" })).toBeInTheDocument();
  });

  it("draws nothing odd for a car with no laps but a best time", async () => {
    stubApi({ ...routes, "/api/sessions/11377/laps": [] });
    renderApp(PATH);
    expect(await screen.findByText("No timed laps for this car yet.")).toBeInTheDocument();
  });
});

describe("Driver page in live mode (lap 9 of 51)", () => {
  it("shows the place at the lap instead of the result, and only the laps run so far", async () => {
    const { calls } = stubApi(routes);
    renderApp("/driver?drivers=3&lap=9");

    const summary = await card("Driver summary");
    expect(await summary.findByText("P3 at lap 9")).toBeInTheDocument();
    expect(summary.queryByText(/Finished/)).toBeNull();
    expect(calls.some((c) => c.includes("/results"))).toBe(false);  // no result, no points
    await waitFor(() => expect(calls).toContain("/api/sessions/11377/pace?up_to_lap=9"));

    // Live mode: the laps are there to read, not to choose (the lap is the stream's).
    const laps = await card("Laps");
    await waitFor(() => expect(laps.getAllByRole("row").length).toBeGreaterThan(1));
    expect(laps.queryByRole("button", { name: /^Lap \d+$/ })).toBeNull();
    const numbers = laps.getAllByRole("row").slice(1).map((row) => Number(within(row).getAllByRole("cell")[0].textContent));
    expect(numbers.length).toBeGreaterThan(0);
    expect(Math.max(...numbers)).toBeLessThanOrEqual(9);
    expect(calls.some((c) => c === "/api/sessions/11377/pace")).toBe(false);
  });

  it("shows the result in the full race view", async () => {
    stubApi(routes);
    renderApp("/driver?drivers=3&lap=9&view=full");

    const summary = await card("Driver summary");
    expect(await summary.findByText(/Finished/)).toBeInTheDocument();
    expect(summary.queryByText("P3 at lap 9")).toBeNull();
  });
});
