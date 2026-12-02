import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, apiPost } from "../src/api/client";
import { AdminProvider, useAdmin, type Admin } from "../src/state/admin";
import { stubApi } from "./helpers";

let admin: Admin;
function Probe() {
  admin = useAdmin();
  return (
    <>
      <output data-testid="token">{admin.token ?? "none"}</output>
      <output data-testid="notice">{admin.notice ?? ""}</output>
    </>
  );
}

const EXPIRED = "Your sign-in expired. Sign in again.";
const login = { "POST /api/auth/login": { access_token: "tok-1", token_type: "bearer", expires_in: 900 } };

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe("the admin state", () => {
  it("keeps the token in sessionStorage and never in localStorage", async () => {
    stubApi(login);
    const set = vi.spyOn(Storage.prototype, "setItem");
    render(<AdminProvider><Probe /></AdminProvider>);

    await act(() => admin.signIn("secret"));

    expect(screen.getByTestId("token")).toHaveTextContent("tok-1");
    const writes = set.mock.calls.map(([key]) => key);
    expect(writes).toContain("f1.admin");
    expect(JSON.parse(sessionStorage.getItem("f1.admin") ?? "{}").token).toBe("tok-1");
    expect(localStorage.length).toBe(0);
    for (const [index, call] of set.mock.calls.entries()) {
      if (call[0] === "f1.admin") expect(set.mock.contexts[index]).toBe(sessionStorage);
    }
  });

  it("rethrows a refused password", async () => {
    stubApi({ "POST /api/auth/login": () => Promise.resolve(new Response(
      JSON.stringify({ error: { code: "unauthorized", message: "Wrong password.", details: null } }), { status: 401 })) });
    render(<AdminProvider><Probe /></AdminProvider>);

    await expect(act(() => admin.signIn("nope"))).rejects.toMatchObject({ status: 401, message: "Wrong password." });
    expect(screen.getByTestId("token")).toHaveTextContent("none");
  });

  it("signs out with the notice when a call comes back 401", async () => {
    stubApi(login);
    render(<AdminProvider><Probe /></AdminProvider>);
    await act(() => admin.signIn("secret"));

    await act(async () => {
      await expect(admin.call(() => Promise.reject(new ApiError(401, "unauthorized", "no")))).rejects.toBeInstanceOf(ApiError);
    });

    expect(screen.getByTestId("token")).toHaveTextContent("none");
    expect(screen.getByTestId("notice")).toHaveTextContent(EXPIRED);
    expect(sessionStorage.getItem("f1.admin")).toBeNull();
  });

  it("passes the token to the call", async () => {
    stubApi(login);
    render(<AdminProvider><Probe /></AdminProvider>);
    await act(() => admin.signIn("secret"));
    const fn = vi.fn(async (token: string) => token.length);
    await act(async () => { expect(await admin.call(fn)).toBe(5); });
    expect(fn).toHaveBeenCalledWith("tok-1");
  });

  it("restores a stored token that has not expired", async () => {
    sessionStorage.setItem("f1.admin", JSON.stringify({ token: "kept", expiresAt: Date.now() + 60_000 }));
    render(<AdminProvider><Probe /></AdminProvider>);
    expect(screen.getByTestId("token")).toHaveTextContent("kept");
  });

  it("does not restore an expired token", () => {
    sessionStorage.setItem("f1.admin", JSON.stringify({ token: "old", expiresAt: Date.now() - 1 }));
    render(<AdminProvider><Probe /></AdminProvider>);
    expect(screen.getByTestId("token")).toHaveTextContent("none");
  });

  it("clears sessionStorage on sign-out", async () => {
    stubApi(login);
    render(<AdminProvider><Probe /></AdminProvider>);
    await act(() => admin.signIn("secret"));
    act(() => admin.signOut());
    expect(screen.getByTestId("token")).toHaveTextContent("none");
    expect(sessionStorage.getItem("f1.admin")).toBeNull();
  });

  it("signs out by itself when the token runs out", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    stubApi({ "POST /api/auth/login": { access_token: "tok-1", token_type: "bearer", expires_in: 1 } });
    render(<AdminProvider><Probe /></AdminProvider>);
    await act(() => admin.signIn("secret"));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.getByTestId("notice")).toHaveTextContent(EXPIRED);
    expect(screen.getByTestId("token")).toHaveTextContent("none");
  });

  it("sends the bearer token with a post", async () => {
    const seen: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: unknown, init?: RequestInit) => {
      seen.push(String((init?.headers as Record<string, string>).Authorization));
      return new Response("{}", { status: 200 });
    }));
    await apiPost("/api/x", {}, "abc");
    expect(seen).toEqual(["Bearer abc"]);
  });
});
