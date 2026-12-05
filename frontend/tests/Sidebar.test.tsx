import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { pageMeta } from "../src/components/layout/nav";
import * as fx from "./api-fixtures";
import { DriverToggle, LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

const PAGES = ["Overview", "Driver", "Compare", "Anomalies", "Assistant", "Replay", "Admin"];

describe("the sidebar", () => {
  it("lists every page, keeps the race and lap, and marks the current page", async () => {
    stubApi(routes);
    renderApp("/?session=11377&lap=9&drivers=3,63");

    const nav = await screen.findByRole("navigation", { name: "Pages" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(PAGES);
    for (const link of links) {
      expect(link.getAttribute("href")).toContain("?session=11377&lap=9");
    }
    // The drivers picked here belong to this page: only its own link keeps them.
    expect(within(nav).getByRole("link", { name: "Overview" }).getAttribute("href")).toBe("/?session=11377&lap=9&drivers=3,63");
    expect(within(nav).getByRole("link", { name: "Driver" }).getAttribute("href")).toBe("/driver?session=11377&lap=9");
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Driver" })).not.toHaveAttribute("aria-current");
    expect(screen.getAllByRole("img", { name: "F1 Buddy" }).length).toBeGreaterThan(0);
  });

  it("gives each page its own drivers: a pick on one page stays there and is back when you return", async () => {
    stubApi(routes);
    renderApp("/driver?session=11377&drivers=63", <><LocationProbe /><DriverToggle driver={3} /></>);
    const nav = await screen.findByRole("navigation", { name: "Pages" });
    const location = screen.getByTestId("location");

    await userEvent.click(within(nav).getByRole("link", { name: "Overview" }));
    expect(location.textContent).toBe("?session=11377");
    await userEvent.click(screen.getByRole("button", { name: "Toggle driver 3" }));
    expect(location.textContent).toBe("?session=11377&drivers=3");

    await userEvent.click(within(nav).getByRole("link", { name: "Driver" }));
    expect(location.textContent).toBe("?session=11377&drivers=63");
    await userEvent.click(within(nav).getByRole("link", { name: "Compare" }));
    expect(location.textContent).toBe("?session=11377");
    await userEvent.click(within(nav).getByRole("link", { name: "Overview" }));
    expect(location.textContent).toBe("?session=11377&drivers=3");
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
