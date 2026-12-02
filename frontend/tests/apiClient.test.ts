import { afterEach, describe, expect, it, vi } from "vitest";

import { apiGet } from "../src/api/client";

function stubFetch() {
  const fetchMock = vi.fn(async () => new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiGet", () => {
  it("sends an array parameter as repeated keys", async () => {
    const fetchMock = stubFetch();
    await apiGet("/api/anomalies", { session_key: 1, anomaly_type: ["a", "b"], severity: undefined });
    const url = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]));
    expect(url.search).toBe("?session_key=1&anomaly_type=a&anomaly_type=b");
  });

  it("sends the bearer token only when one is given", async () => {
    const fetchMock = stubFetch();
    await apiGet("/api/x", {}, "secret-token");
    expect((fetchMock.mock.calls[0] as unknown[])[1]).toEqual({ headers: { Authorization: "Bearer secret-token" } });
    await apiGet("/api/x");
    expect((fetchMock.mock.calls[1] as unknown[])[1]).toBeUndefined();
  });
});
