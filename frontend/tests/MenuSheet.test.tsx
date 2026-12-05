import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { pageMeta } from "../src/components/layout/nav";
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

const PAGES = ["Overview", "Driver", "Compare", "Anomalies", "Replay", "Admin", "Assistant"];

describe("the menu sheet", () => {
  it("lists every page by group, keeps the query string and marks the current page", async () => {
    stubApi(routes);
    renderApp("/?session=11377&lap=9&drivers=3,63");

    await userEvent.click(await screen.findByRole("button", { name: "Open menu" }));
    const sheet = screen.getByRole("dialog", { name: "Menu" });
    const links = within(sheet).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(PAGES);
    for (const link of links) {
      expect(link.getAttribute("href")).toContain("?session=11377&lap=9&drivers=3,63");
    }
    expect(within(sheet).getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(within(sheet).getByText("Analysis")).toBeInTheDocument();
    expect(within(sheet).getByText("Pipeline")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "F1 Buddy" }).length).toBeGreaterThan(0);
  });

  it("opens as a drawer from the menu button and closes with Escape, focus going back", async () => {
    stubApi(routes);
    renderApp("/driver?session=11377");

    const menu = await screen.findByRole("button", { name: "Open menu" });
    await userEvent.click(menu);
    const drawer = screen.getByRole("dialog", { name: "Menu" });
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(within(drawer).getByRole("link", { name: "Driver" })).toHaveAttribute("aria-current", "page");
    expect(drawer.contains(document.activeElement)).toBe(true);

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
    expect(menu).toHaveFocus();
  });

  it("focuses the current page when opened and returns focus to the menu button even if a click didn't focus it", async () => {
    // Safari doesn't focus a clicked button: the opener is the body, so the drawer must fall back to the button.
    stubApi(routes);
    renderApp("/driver?session=11377");

    const menu = await screen.findByRole("button", { name: "Open menu" });
    fireEvent.click(menu);  // no focus, like Safari
    const drawer = screen.getByRole("dialog", { name: "Menu" });
    expect(within(drawer).getByRole("link", { name: "Driver" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
    expect(menu).toHaveFocus();
  });

  it("names the page from the path, anomaly details included", () => {
    expect(pageMeta("/anomalies/abc").label).toBe("Anomalies");
    expect(pageMeta("/").title).toBe("Race overview");
    expect(pageMeta("/compare").subtitle).toBe("Two drivers, head to head");
    expect(pageMeta("/nowhere").label).toBe("Overview");
  });
});
