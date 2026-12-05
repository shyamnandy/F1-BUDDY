import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { navEntries } from "../src/components/layout/nav";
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

const QUERY = "?session=11377&lap=9&drivers=3,63";
const pages = () => screen.findByRole("navigation", { name: "Pages" });

describe("the top bar", () => {
  it("orders Overview, Analysis, Pipeline, Assistant", async () => {
    expect(navEntries().map((e) => (e.kind === "link" ? e.item.label : e.label)))
      .toEqual(["Overview", "Analysis", "Pipeline", "Assistant"]);
    stubApi(routes);
    renderApp(`/${QUERY}`);
    const nav = await pages();
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: "Analysis" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Pipeline" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Assistant" }).getAttribute("href")).toContain(QUERY);
  });

  it("opens a menu with a click, keeps the query string, and closes with Escape back on its button", async () => {
    stubApi(routes);
    renderApp(`/${QUERY}`);
    const analysis = within(await pages()).getByRole("button", { name: "Analysis" });
    await userEvent.click(analysis);
    expect(analysis).toHaveAttribute("aria-expanded", "true");
    const nav = await pages();
    for (const name of ["Driver", "Compare", "Anomalies"]) {
      expect(within(nav).getByRole("link", { name }).getAttribute("href")).toContain(QUERY);
    }
    expect(within(nav).getByText("At this lap")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(analysis).toHaveAttribute("aria-expanded", "false");
    expect(analysis).toHaveFocus();
  });

  it("opens from the keyboard on its first link and moves with the arrows", async () => {
    stubApi(routes);
    renderApp(`/${QUERY}`);
    const nav = await pages();
    const analysis = within(nav).getByRole("button", { name: "Analysis" });
    analysis.focus();
    fireEvent.keyDown(analysis, { key: "ArrowDown" });
    expect(await within(nav).findByRole("link", { name: "Driver" })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(within(nav).getByRole("link", { name: "Compare" })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
    expect(within(nav).getByRole("link", { name: "Driver" })).toHaveFocus();
  });

  it("marks the menu that holds the current page", async () => {
    stubApi(routes);
    renderApp("/driver?session=11377");
    const nav = await pages();
    const analysis = within(nav).getByRole("button", { name: "Analysis" });
    expect(analysis).toHaveAttribute("data-current");
    expect(within(nav).getByRole("button", { name: "Pipeline" })).not.toHaveAttribute("data-current");
    await userEvent.click(analysis);
    expect(within(nav).getByRole("link", { name: "Driver" })).toHaveAttribute("aria-current", "page");
  });

  it("opens the assistant from Ask Buddy where it isn't docked", async () => {
    stubApi(routes);
    renderApp("/?session=11377");
    await userEvent.click(await screen.findByRole("button", { name: "Ask Buddy" }));
    expect(screen.getByRole("dialog", { name: "Assistant" })).toBeInTheDocument();
  });
});

describe("a menu under a mouse", () => {
  it("stays closed after a link inside it is clicked, and the next click opens it again", async () => {
    stubApi(routes);
    renderApp("/?session=11377");
    const pipeline = within(await pages()).getByRole("button", { name: "Pipeline" });
    await userEvent.click(pipeline);
    await userEvent.click(screen.getByRole("link", { name: "Replay" }));
    await new Promise((resolve) => setTimeout(resolve, 250));  // past the hover timers
    expect(pipeline).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(pipeline);
    expect(pipeline).toHaveAttribute("aria-expanded", "true");
  });
});
