import { describe, expect, it, vi } from "vitest";

import { relay } from "../api/gemini";

const SECRET = "s3cret-value";

function call(path: string, headers: Record<string, string> = {}, query = "") {
  return new Request(`https://f1-buddy.vercel.app/api/gemini?path=${encodeURIComponent(path)}${query}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": "KEY", "x-relay-secret": SECRET, ...headers },
    body: JSON.stringify({ model: "gemini-3.5-flash-lite" }),
  });
}

const upstreamOk = () => vi.fn(async () =>
  new Response(JSON.stringify({ id: "i1" }), { status: 200, headers: { "content-type": "application/json" } }));

describe("the Gemini relay", () => {
  it("forwards the request to Google with only the headers Google needs", async () => {
    const fetchImpl = upstreamOk();
    const response = await relay(call("v1/interactions", { cookie: "c=1", "x-other": "x" }, "&alt=json"), SECRET,
      fetchImpl as unknown as typeof fetch);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "i1" });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1/interactions?alt=json");
    const sent = new Headers(init.headers);
    expect(sent.get("x-goog-api-key")).toBe("KEY");
    expect(sent.get("x-relay-secret")).toBeNull();
    expect(sent.get("cookie")).toBeNull();
    expect(new TextDecoder().decode(init.body as ArrayBuffer)).toBe('{"model":"gemini-3.5-flash-lite"}');
  });

  it("passes Google's status and body back unchanged", async () => {
    const fetchImpl = vi.fn(async () => new Response('{"error":{"code":429}}',
      { status: 429, headers: { "content-type": "application/json" } }));
    const response = await relay(call("v1beta/models/x:generateContent"), SECRET, fetchImpl as unknown as typeof fetch);
    expect(response.status).toBe(429);
    expect(await response.text()).toBe('{"error":{"code":429}}');
  });

  it("refuses a wrong or missing secret without calling Google", async () => {
    const fetchImpl = upstreamOk();
    expect((await relay(call("v1/interactions", { "x-relay-secret": "nope" }), SECRET,
      fetchImpl as unknown as typeof fetch)).status).toBe(403);
    const noHeader = new Request("https://f1-buddy.vercel.app/api/gemini?path=v1/interactions", { method: "POST" });
    expect((await relay(noHeader, SECRET, fetchImpl as unknown as typeof fetch)).status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("only forwards Gemini API paths", async () => {
    const fetchImpl = upstreamOk();
    for (const path of ["", "admin", "v1/../../etc", "https://evil.example/v1/x", "v2/interactions"]) {
      expect((await relay(call(path), SECRET, fetchImpl as unknown as typeof fetch)).status).toBe(400);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("says so when the secret isn't configured", async () => {
    const response = await relay(call("v1/interactions"), undefined);
    expect(response.status).toBe(503);
    expect((await response.json()).error.status).toBe("UNAVAILABLE");
  });
});
