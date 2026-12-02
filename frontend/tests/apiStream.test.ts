import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, apiStream } from "../src/api/client";
import type { ProgressEvent } from "../src/api/types";
import * as fx from "./api-fixtures";
import { sse, sseText } from "./helpers";

const QUOTA = "AI quota reached for today; it resets at midnight Pacific time (about 12:30–1:30 PM IST).";
const STEP = { step: "model", call: 1, model: "gemini-3.8-flash", after_tools: false };

function stubFetch(response: Response) {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiStream", () => {
  it("relays steps and resolves with the answer, even when a frame is split across chunks", async () => {
    const fetchMock = stubFetch(sse([
      ["step", { step: "context" }], ["step", STEP], ["step", { step: "tools", tools: ["get_lap_times"] }],
      ["answer", fx.aiAnswer],
    ]));
    const steps: ProgressEvent[] = [];

    const answer = await apiStream("/api/ai/query/stream", { question: "Who won?" }, (event) => steps.push(event));

    expect(answer).toEqual(fx.aiAnswer);
    expect(steps).toEqual([{ step: "context" }, STEP, { step: "tools", tools: ["get_lap_times"] }]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.pathname).toBe("/api/ai/query/stream");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ question: "Who won?" }));
  });

  it("skips keepalive comments", async () => {
    stubFetch(sseText(
      `: keepalive\n\nevent: step\ndata: ${JSON.stringify(STEP)}\n\n: keepalive\n\n`
      + `event: answer\ndata: ${JSON.stringify(fx.aiAnswer)}\n\n`));
    const onStep = vi.fn();

    await expect(apiStream("/p", {}, onStep)).resolves.toEqual(fx.aiAnswer);
    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onStep).toHaveBeenCalledWith(STEP);
  });

  it("throws the API's error from an error event", async () => {
    stubFetch(sse([
      ["step", STEP],
      ["error", { status: 429, error: { code: "ai_quota", message: QUOTA, details: null } }],
    ]));
    const onStep = vi.fn();

    const failure = await apiStream("/p", {}, onStep).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status: 429, code: "ai_quota", message: QUOTA });
    expect(onStep).toHaveBeenCalledWith(STEP);
  });

  it("a stream that ends without an answer fails like a lost connection", async () => {
    stubFetch(sse([["step", STEP]]));

    const failure = await apiStream("/p", {}, vi.fn()).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(TypeError);
    expect(failure).not.toBeInstanceOf(ApiError);
    expect((failure as Error).message).toBe("The answer stream ended early.");
  });

  it("accepts a plain JSON answer", async () => {
    stubFetch(new Response(JSON.stringify(fx.aiAnswer), { status: 200, headers: { "Content-Type": "application/json" } }));
    const onStep = vi.fn();

    await expect(apiStream("/p", {}, onStep)).resolves.toEqual(fx.aiAnswer);
    expect(onStep).not.toHaveBeenCalled();
  });

  it("throws ApiError for an HTTP error before the stream", async () => {
    stubFetch(new Response(JSON.stringify({ error: { code: "not_found", message: "Unknown session.", details: null } }),
      { status: 404, headers: { "Content-Type": "application/json" } }));

    const failure = await apiStream("/p", {}, vi.fn()).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status: 404, code: "not_found", message: "Unknown session." });
  });

  it("splits frames on a CRLF pair that arrives in two chunks", async () => {
    const frame = (event: string, data: unknown) => `event: ${event}\r\ndata: ${JSON.stringify(data)}\r\n\r\n`;
    const text = frame("step", STEP) + frame("answer", fx.aiAnswer);
    // cut between the \r and the \n of the first blank line
    const cut = text.indexOf("\r\n\r\n") + 3;
    const bytes = new TextEncoder().encode(text);
    stubFetch(new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, cut));
        controller.enqueue(bytes.slice(cut));
        controller.close();
      },
    }), { status: 200, headers: { "Content-Type": "text/event-stream" } }));
    const onStep = vi.fn();

    await expect(apiStream("/p", {}, onStep)).resolves.toEqual(fx.aiAnswer);
    expect(onStep).toHaveBeenCalledWith(STEP);
  });

  it("reports a malformed frame as a connection error and cancels the reader", async () => {
    const cancel = vi.fn(async () => {});
    const chunk = new TextEncoder().encode("event: answer\ndata: {not json\n\n");
    let sent = false;
    const body = {
      getReader: () => ({
        read: async () => (sent ? { done: true, value: undefined } : (sent = true, { done: false, value: chunk })),
        cancel,
      }),
    };
    const response = new Response(null, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    Object.defineProperty(response, "body", { value: body });
    stubFetch(response);

    const failure = await apiStream("/p", {}, vi.fn()).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(TypeError);
    expect(failure).not.toBeInstanceOf(SyntaxError);
    expect(cancel).toHaveBeenCalled();
  });
});
