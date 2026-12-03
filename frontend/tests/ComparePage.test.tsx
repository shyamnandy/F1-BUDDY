import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cloneElement, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

vi.mock("recharts", async (importOriginal) => {
  const recharts = await importOriginal<typeof import("recharts")>();
  return {
    ...recharts,
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
      cloneElement(children, { width: 800, height: 160 }),
  };
});

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/analytics/driver-comparison": fx.comparison,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

const PATH = "/compare?drivers=3,63&lap=30";
const card = async (name: string) => within((await screen.findByRole("heading", { name })).closest("section")!);

describe("Compare page", () => {
  it("asks for two drivers when only one is chosen", async () => {
    stubApi(routes);
    renderApp("/compare?drivers=3");
    expect(await screen.findByRole("heading", { name: "Choose two drivers to compare" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Laps compared" })).toBeNull();
  });

  it("shows the roster error instead of endless skeletons", async () => {
    stubApi({
      ...routes,
      "/api/sessions/11377/drivers": () => json(
        { error: { code: "internal_error", message: "Driver list unavailable.", details: null } }, 500),
    });
    renderApp("/compare?drivers=1,4");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByLabelText(/Loading/)).toBeNull());
    // The picker's own roster refetch must not send the page back to skeletons.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByText("The driver list didn't load.")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Loading/)).toBeNull();
  });

  it("names the car the session doesn't have", async () => {
    stubApi(routes);
    renderApp("/compare?drivers=99,3");
    expect(await screen.findByText(/Car 99 isn't in this session/)).toBeInTheDocument();
  });

  it("shows the five cards, each with an Ask button", async () => {
    stubApi(routes);
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByText("Over the lap: VER 0.240 s faster")).toBeInTheDocument();
    for (const title of ["Delta over the lap", "Speed, throttle and brake", "Where the time went", "Corner by corner"]) {
      expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("button", { name: /^Ask the assistant about/ })).toHaveLength(5);
  });

  it("describes both laps, the sectors and the plain-words summary", async () => {
    stubApi(routes);
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByText("Lap 27")).toBeInTheDocument();
    expect(laps.getByText("Lap 30")).toBeInTheDocument();
    expect(laps.getByText("Each driver's fastest clean lap.")).toBeInTheDocument();
    expect(laps.getByText("S1 VER 0.050 s faster")).toBeInTheDocument();
    expect(laps.getByText(/VER was 0\.240 s faster over the lap\. Biggest gain for VER: Turn 1; biggest loss: Straight 1\./))
      .toBeInTheDocument();
    expect(laps.getByText("I1 VER +2.0 km/h")).toBeInTheDocument();
  });

  it("capitalises the selection sentence and says '1 lap old' for a new tyre", async () => {
    const cmp = { ...fx.comparison, laps: { ...fx.comparison.laps, selection: "each driver's fastest clean lap.",
      a: { ...fx.comparison.laps.a, conditions: { ...fx.comparison.laps.a.conditions, tyre_age_laps: 1 } } } };
    stubApi({ ...routes, "/api/analytics/driver-comparison": cmp });
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByText("Each driver's fastest clean lap.")).toBeInTheDocument();
    expect(laps.getByText("1 lap old")).toBeInTheDocument();
    expect(laps.getByText("15 laps old")).toBeInTheDocument();
  });

  it("labels the brake panel in % like the other pages", async () => {
    stubApi(routes);
    renderApp(PATH);
    const figure = await screen.findByRole("figure", { name: /Speed, throttle and brake/ });
    expect(within(figure).getByText("Brake").parentElement).toHaveTextContent("%");
  });

  it("gives the traces figure its name", async () => {
    stubApi(routes);
    renderApp(PATH);
    expect(await screen.findByRole("figure", { name: "Speed, throttle and brake: VER against RUS over distance" }))
      .toBeInTheDocument();
  });

  it("lists the corners with who braked later", async () => {
    stubApi(routes);
    renderApp(PATH);
    const corners = await card("Corner by corner");
    expect(await corners.findByText("RUS brakes 12 m later")).toBeInTheDocument();
    expect(corners.getByText("VER on throttle 6 m earlier")).toBeInTheDocument();
  });

  it("applies the same-lap setting in one history entry and asks for it", async () => {
    const { calls } = stubApi(routes);
    renderApp(PATH, <LocationProbe />);
    const laps = await card("Laps compared");
    await userEvent.click(await laps.findByRole("radio", { name: "Same lap" }));
    await userEvent.clear(laps.getByLabelText("Lap number"));
    await userEvent.type(laps.getByLabelText("Lap number"), "30");
    await userEvent.click(laps.getByRole("button", { name: "Apply" }));

    const probe = screen.getByTestId("location");
    expect(probe.textContent).toContain("mode=same_lap");
    expect(probe.textContent).toContain("laps=30");
    expect(probe.dataset.nav).toBe("PUSH");
    await waitFor(() => expect(calls.some((c) => c.startsWith("/api/analytics/driver-comparison")
      && c.includes("mode=same_lap") && c.includes("laps=30"))).toBe(true));
  });

  it("uses the dashboard's lap for same lap", async () => {
    const { calls } = stubApi(routes);
    renderApp("/compare?drivers=3,63&lap=30&mode=same_lap");
    await waitFor(() => expect(calls.some((c) => c.includes("mode=same_lap") && c.includes("laps=30"))).toBe(true));
  });

  it("uses the whole race for median clean", async () => {
    const { calls } = stubApi(routes);
    renderApp("/compare?drivers=3,63&mode=median_clean&view=full");
    await waitFor(() => expect(calls.some((c) => c.includes("mode=median_clean") && c.includes("laps=2-51"))).toBe(true));
  });

  it("shows the API's message in Laps compared, with no retry, and nothing to show elsewhere", async () => {
    stubApi({
      ...routes,
      "/api/analytics/driver-comparison": () => json(
        { error: { code: "invalid_request", message: "Lap 99 doesn't exist for VER.", details: null } }, 422),
    });
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByText("Lap 99 doesn't exist for VER.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    const delta = await card("Delta over the lap");
    expect(await delta.findByText("No comparison to show.")).toBeInTheDocument();
  });

  it("shows a 404 in Laps compared with no retry", async () => {
    stubApi({
      ...routes,
      "/api/analytics/driver-comparison": () => json(
        { error: { code: "not_found", message: "VER has no lap 99.", details: null } }, 404),
    });
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByText("VER has no lap 99.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("offers a retry when the connection is lost", async () => {
    stubApi({ ...routes, "/api/analytics/driver-comparison": () => Promise.reject(new TypeError("Failed to fetch")) });
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("drops mode and laps when Fastest clean is applied", async () => {
    stubApi(routes);
    renderApp("/compare?drivers=3,63&lap=30&mode=same_lap&laps=28", <LocationProbe />);
    const laps = await card("Laps compared");
    await userEvent.click(await laps.findByRole("radio", { name: "Fastest clean" }));
    await userEvent.click(laps.getByRole("button", { name: "Apply" }));
    const search = screen.getByTestId("location").textContent!;
    expect(search).not.toContain("mode");
    expect(search).not.toContain("laps");
    expect(search).toContain("drivers=3,63");
  });

  it("fills the lap inputs from the dashboard once it has loaded", async () => {
    stubApi({
      ...routes,
      "/api/sessions/11377": () => new Promise((r) => setTimeout(() => r(new Response(JSON.stringify(fx.sessionDetail))), 60)),
      "/api/sessions/11377/state": () => new Promise((r) => setTimeout(() => r(new Response(JSON.stringify(fx.raceState30))), 60)),
    });
    renderApp("/compare?drivers=3,63&mode=same_lap");
    const laps = await card("Laps compared");
    await waitFor(() => expect(laps.getByLabelText("Lap number")).toHaveValue(30));
  });

  it("fills the median range with the race length once loaded", async () => {
    stubApi({
      ...routes,
      "/api/sessions/11377": () => new Promise((r) => setTimeout(() => r(new Response(JSON.stringify(fx.sessionDetail))), 60)),
    });
    renderApp("/compare?drivers=3,63&mode=median_clean&view=full");
    const laps = await card("Laps compared");
    await waitFor(() => expect(laps.getByLabelText("To lap")).toHaveValue(51));
    expect(laps.getByLabelText("From lap")).toHaveValue(2);
  });

  it("doesn't ask for a comparison with a car the session doesn't have", async () => {
    const { calls } = stubApi(routes);
    renderApp("/compare?drivers=99,3");
    await screen.findByText(/Car 99 isn't in this session/);
    expect(calls.some((c) => c.startsWith("/api/analytics/driver-comparison"))).toBe(false);
  });

  it("says Level, not 0.000 s faster, for a negligible gap", async () => {
    stubApi({ ...routes, "/api/analytics/driver-comparison": { ...fx.comparison, lap_delta_s: 0.0004 } });
    renderApp(PATH);
    const laps = await card("Laps compared");
    expect(await laps.findByText("Over the lap: Level")).toBeInTheDocument();
    expect(laps.queryByText(/0\.000 s faster/)).toBeNull();
  });

  it("asks about the compared laps with both drivers, once per lap", async () => {
    const { posted, calls } = stubApi({
      ...routes,
      "POST /api/ai/query/stream": () => Promise.resolve(new Response(JSON.stringify(
        { error: { code: "not_found", message: "stubbed", details: null } }), { status: 404 })),
    });
    renderApp(PATH);
    const delta = await card("Delta over the lap");
    await userEvent.click(await delta.findByRole("button", { name: "Ask the assistant about Delta over the lap" }));
    await waitFor(() => expect(calls).toContain("POST /api/ai/query/stream"));
    const body = posted[0] as { question: string; drivers: number[]; laps: number[]; card: string };
    expect(body.question).toBe("Where did VER gain and lose time against RUS over the lap?");
    expect(body.drivers).toEqual([3, 63]);
    expect(body.laps).toEqual([27, 30]);
  });
});

describe("Compare page in live mode (lap 9 of 51)", () => {
  it("compares only the laps run so far", async () => {
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 } });
    renderApp("/compare?drivers=3,63");

    await card("Laps compared");
    await waitFor(() => expect(calls.some((c) => c.startsWith("/api/analytics/driver-comparison?"))).toBe(true));
    const compared = calls.filter((c) => c.startsWith("/api/analytics/driver-comparison?"));
    expect(compared.every((c) => c.includes("up_to_lap=9"))).toBe(true);
  });

  it("pools the median laps up to the lap, not the race's end", async () => {
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 } });
    renderApp("/compare?drivers=3,63&mode=median_clean");

    await card("Laps compared");
    await waitFor(() => expect(calls.some((c) => c.startsWith("/api/analytics/driver-comparison?"))).toBe(true));
    const call = calls.find((c) => c.startsWith("/api/analytics/driver-comparison?"))!;
    expect(new URL(call, "http://x").searchParams.get("laps")).toBe("2-9");
  });

  it("sends no up_to_lap in the full race view", async () => {
    const { calls } = stubApi({ ...routes, "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 } });
    renderApp("/compare?drivers=3,63&view=full");

    await card("Laps compared");
    await waitFor(() => expect(calls.some((c) => c.startsWith("/api/analytics/driver-comparison?"))).toBe(true));
    expect(calls.some((c) => c.includes("up_to_lap"))).toBe(false);
  });
});
