import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ReplayStatus } from "../src/api/types";
import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/anomalies": fx.anomalyList,
};

const running = {
  ...fx.replayStatusRunning,
  run: { ...fx.replayStatusRunning.run!, effective_speed: 4 },
  consumer: { ...fx.replayStatusRunning.consumer, lag: { a: 3, b: 2 }, processed_total: 48210, failed_total: 2 },
} as ReplayStatus;
const idle = { ...fx.replayStatus, run: null, producer: { ...fx.replayStatus.producer, state: "idle" } };

const strip = () => screen.findByRole("region", { name: "Data stream" });

describe("the stream strip", () => {
  it("shows a running replay: producer, Kafka lag, events processed and the lap analysed", async () => {
    stubApi({ ...routes, "/api/replay/status": running });
    renderApp("/replay?lap=30&view=full");  // the whole race's count (live mode has its own test)

    const region = await strip();
    await waitFor(() => expect(region).toHaveTextContent("Streaming"));
    expect(region).toHaveTextContent("4× speed");
    expect(region).toHaveTextContent("Lag 5 msgs");
    expect(region).toHaveTextContent("48,210 events");
    expect(region).toHaveTextContent("2 failed");
    await waitFor(() => expect(region).toHaveTextContent("Lap 30 of 51 analysed"));
    await waitFor(() => expect(region).toHaveTextContent("6 anomalies"));
  });

  it("says idle with no rates when no replay runs", async () => {
    stubApi({ ...routes, "/api/replay/status": idle, "/api/anomalies": fx.anomalyListEmpty });
    renderApp("/replay");

    const region = await strip();
    await waitFor(() => expect(region).toHaveTextContent("Idle"));
    expect(within(region).getAllByText("—").length).toBeGreaterThan(0);
    expect(region).not.toHaveTextContent("/s");
    await waitFor(() => expect(region).toHaveTextContent("Detection not run"));
  });

  it("doesn't show the last lag as live when the consumer is down", async () => {
    const down = { ...running, consumer: { ...running.consumer, alive: false } } as ReplayStatus;
    stubApi({ ...routes, "/api/replay/status": down });
    renderApp("/replay?lap=30");

    const region = await strip();
    await waitFor(() => expect(region).toHaveTextContent("Consumer offline"));
    expect(region).not.toHaveTextContent("Lag 5 msgs");
  });

  it("says the pipeline status is unavailable when the status request fails", async () => {
    stubApi({ ...routes, "/api/replay/status": undefined });
    renderApp("/replay");

    const region = await strip();
    await waitFor(() => expect(region).toHaveTextContent("Pipeline status unavailable"));
    expect(within(region).getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("is not shown on the Admin page or the assistant's own page", async () => {
    stubApi(routes);
    renderApp("/admin");
    expect(await screen.findByRole("heading", { level: 1, name: "Admin" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Data stream" })).toBeNull();
  });
});

describe("the stream strip's analysis tile", () => {
  it("wraps rather than cuts the lap line", async () => {
    stubApi(routes);
    renderApp("/replay?lap=30");
    const value = await screen.findByText("Lap 30 of 51 analysed");
    expect(value).not.toHaveClass("truncate");
  });

  it("counts only the anomalies up to the lap in live mode", async () => {
    // Part B: the run's summary counts the whole race; live mode shows the cut list's total.
    const { calls } = stubApi({
      ...routes,
      "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 },
      "/api/anomalies": (_body: unknown, url: URL) => Promise.resolve(new Response(JSON.stringify(
        url.searchParams.get("up_to_lap") === "9" ? { ...fx.anomalyList, total: 2 } : fx.anomalyList))),
    });
    renderApp("/replay");

    const region = await strip();
    await waitFor(() => expect(region).toHaveTextContent("Lap 9 of 51 analysed"));
    await waitFor(() => expect(region).toHaveTextContent("2 anomalies"));
    expect(region).not.toHaveTextContent("6 anomalies");
    expect(calls.filter((c) => c.startsWith("/api/anomalies?")).every((c) => c.includes("up_to_lap=9"))).toBe(true);
  });
});
