import type { ProgressEvent } from "./types";

// VITE_API_BASE_URL is the only build-time variable (spec §13).
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

type Params = Record<string, string | number | string[] | null | undefined>;

/** The JSON body, or an ApiError carrying the API's envelope message ({"error": {"code", "message"}}). */
async function readBody<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.code ?? "http_error",
      body?.error?.message ?? `The API answered ${response.status}.`);
  }
  return body as T;
}

/** GET a JSON resource. A request that never reaches the API rejects with fetch's TypeError, not an ApiError. */
export async function apiGet<T>(path: string, params: Params = {}, token?: string): Promise<T> {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, item));  // repeated keys
    else if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return readBody<T>(await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined));
}

function post(path: string, body: unknown, token?: string): Promise<Response> {
  return fetch(new URL(path, BASE_URL), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

/** POST a JSON body; errors are handled as in apiGet. */
export async function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  return readBody<T>(await post(path, body, token));
}

/** One server-sent event: its name and data, or null for a keepalive comment. */
function parseFrame(frame: string): { event: string; data: string } | null {
  let event = "message";
  const data: string[] = [];
  for (const line of frame.split("\n")) {
    if (line === "" || line.startsWith(":")) continue;
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
  }
  return data.length ? { event, data: data.join("\n") } : null;
}

/**
 * POST a JSON body and read the server-sent events that answer it: each "step" goes to onStep, then "answer" resolves
 * and "error" throws the API's error. A JSON response (a cached answer, or an error before the stream began) is
 * handled as in apiPost. A stream that ends with no answer rejects with a TypeError, like a lost connection.
 */
export async function apiStream<T>(
  path: string, body: unknown, onStep: (event: ProgressEvent) => void,
): Promise<T> {
  const response = await post(path, body);
  if (!response.ok || response.headers.get("Content-Type")?.includes("application/json") || !response.body) {
    return readBody<T>(response);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const handle = (frame: string): { answer: T } | undefined => {
    const parsed = parseFrame(frame);
    if (!parsed) return undefined;
    let data;
    try {
      data = JSON.parse(parsed.data);
    } catch {
      // A garbled frame is a broken connection, not a bug to show the user as a parse error.
      throw new TypeError("The answer stream was garbled.");
    }
    if (parsed.event === "step") onStep(data as ProgressEvent);
    else if (parsed.event === "answer") return { answer: data as T };
    else if (parsed.event === "error") {
      throw new ApiError(data.status, data.error?.code ?? "http_error", data.error?.message ?? "The AI request failed.");
    }
    return undefined;
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      // Normalise on the buffer, not the chunk: a \r\n pair can be split across two chunks.
      buffer = (buffer + decoder.decode(value, { stream: !done })).replace(/\r\n/g, "\n");
      let end = buffer.indexOf("\n\n");
      while (end !== -1) {
        const result = handle(buffer.slice(0, end));
        if (result) return result.answer;
        buffer = buffer.slice(end + 2);
        end = buffer.indexOf("\n\n");
      }
      if (done) break;
    }
    if (buffer.trim()) {
      const result = handle(buffer);
      if (result) return result.answer;
    }
    throw new TypeError("The answer stream ended early.");
  } finally {
    reader.cancel().catch(() => {});
  }
}
