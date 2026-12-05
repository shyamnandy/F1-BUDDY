import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

const TOKEN = "tok-secret";
const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/anomalies": fx.anomalyList,
  "POST /api/auth/login": { access_token: TOKEN, token_type: "bearer", expires_in: 900 },
};

/** The sidebar rail's logo (the first F1 Buddy image on the page). */
const railLogo = () => screen.getAllByRole("img", { name: "F1 Buddy" })[0];
const isFront = (img: HTMLElement) => img.getAttribute("src")!.includes("f1-logo-front-");

beforeEach(() => localStorage.clear());

describe("the site logo", () => {
  it("is the side view by default, and when the setting can't be read", async () => {
    stubApi(routes);  // no /api/settings: a 404, as before the migration runs
    renderApp("/");
    await screen.findAllByRole("img", { name: "F1 Buddy" });
    expect(isFront(railLogo())).toBe(false);
  });

  it("is the front view when the admin chose it, and remembers it for the next visit", async () => {
    stubApi({ ...routes, "/api/settings": { logo: "front" } });
    renderApp("/");
    await waitFor(() => expect(isFront(railLogo())).toBe(true));
    expect(localStorage.getItem("ti.logo")).toBe("front");
  });

  it("starts on the remembered choice before the setting arrives", async () => {
    localStorage.setItem("ti.logo", "front");
    stubApi({ ...routes, "/api/settings": () => new Promise<Response>(() => {}) });  // never answers
    renderApp("/");
    expect(isFront((await screen.findAllByRole("img", { name: "F1 Buddy" }))[0])).toBe(true);
  });
});

describe("Admin page: the site logo card", () => {
  const signIn = async () => {
    const login = within((await screen.findByRole("heading", { name: "Admin sign-in" })).closest("section")!);
    await userEvent.type(login.getByLabelText("Admin password"), "right");
    fireEvent.click(login.getByRole("button", { name: "Sign in" }));
    return within((await screen.findByRole("heading", { name: "Site logo" })).closest("section")!);
  };

  it("switches every logo on the page to the front view, with the admin token", async () => {
    const api = stubApi({ ...routes, "/api/settings": { logo: "side" },
      "POST /api/admin/settings": (body: unknown) => json(body) });
    renderApp("/admin");
    const card = await signIn();
    expect(card.getByRole("radio", { name: "Side view" })).toHaveAttribute("aria-checked", "true");
    expect(card.getByText("Visitors see the side view.")).toBeInTheDocument();

    await userEvent.click(card.getByRole("radio", { name: "Front view" }));
    await waitFor(() => expect(card.getByRole("radio", { name: "Front view" })).toHaveAttribute("aria-checked", "true"));
    expect(api.posted.at(-1)).toEqual({ logo: "front" });
    expect(api.headers.at(-1)).toMatchObject({ authorization: `Bearer ${TOKEN}` });
    expect(card.getByText("Visitors see the front view.")).toBeInTheDocument();
    expect(isFront(railLogo())).toBe(true);
  });

  it("keeps the current logo and says why when saving fails", async () => {
    stubApi({ ...routes, "/api/settings": { logo: "side" },
      "POST /api/admin/settings": () => json({ error: { code: "internal", message: "The database is down.",
        details: null } }, 500) });
    renderApp("/admin");
    const card = await signIn();
    await userEvent.click(card.getByRole("radio", { name: "Front view" }));
    expect(await card.findByRole("alert")).toHaveTextContent("The database is down.");
    expect(card.getByRole("radio", { name: "Side view" })).toHaveAttribute("aria-checked", "true");
    expect(isFront(railLogo())).toBe(false);
  });

  it("can't switch when the current logo can't be read", async () => {
    stubApi({ ...routes, "/api/settings": () => json({ error: { code: "internal", message: "The database is down.",
      details: null } }, 500) });
    renderApp("/admin");
    const card = await signIn();
    expect(await card.findByText(/The current logo couldn't be read/, {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(card.queryByRole("radio")).not.toBeInTheDocument();
  });
});
