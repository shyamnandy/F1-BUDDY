import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigationType } from "react-router";
import { vi } from "vitest";

import App from "../src/App";
import { useUrlState } from "../src/state/urlState";

/** A fixture (answered as JSON with 200), or a function that builds the Response from the posted body and URL. */
export type Answer = unknown | ((body: unknown, url: URL) => Promise<Response>);
/** Keyed by path for GET ("/api/sessions") or by "POST /path". */
export type Routes = Record<string, Answer>;

/**
 * Stubs fetch with the given routes; anything else answers the API's 404 envelope.
 * `calls` holds path+search for GET and "POST /path" for POST; `posted` holds the parsed POST bodies; `headers` holds each call's request headers (lower-case names).
 */
export function stubApi(routes: Routes) {
  const calls: string[] = [];
  const posted: unknown[] = [];
  const headers: Record<string, string>[] = [];  // request headers, one entry per call, in step with `calls`
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = (init?.method ?? "GET").toUpperCase();
    const key = method === "GET" ? url.pathname : `${method} ${url.pathname}`;
    headers.push(Object.fromEntries(new Headers(init?.headers).entries()));
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    if (method === "GET") {
      calls.push(url.pathname + url.search);
    } else {
      calls.push(key);
      posted.push(body);
    }
    const answer = routes[key];
    if (typeof answer === "function") return (answer as (body: unknown, url: URL) => Promise<Response>)(body, url);
    if (answer === undefined) {
      return new Response(JSON.stringify({ error: { code: "not_found", message: "Not found.", details: null } }),
        { status: 404 });
    }
    return new Response(JSON.stringify(answer), { status: 200, headers: { "Content-Type": "application/json" } });
  }));
  return { calls, posted, headers };
}

/** The whole app at `path`, with a fresh query cache that never retries. `extra` (a LocationProbe) sits beside it. */
export function renderApp(path = "/", extra?: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
        {extra}
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Prints the query string, and whether the last navigation pushed or replaced a history entry (data-nav). */
export function LocationProbe() {
  const location = useLocation();
  const navigation = useNavigationType();
  return <output data-testid="location" data-nav={navigation}>{location.search}</output>;
}

/** Changes the session the way a link would (the top bar has no session picker; the URL parameter stays). */
export function SessionSwitch({ to }: { to: number }) {
  const { setSession } = useUrlState();
  return <button type="button" onClick={() => setSession(to)}>{`Session ${to}`}</button>;
}

/** Moves the link's lap the way an evidence link does (Live mode has no slider to move it). */
export function LapLink({ to }: { to: number }) {
  const { setLap } = useUrlState();
  return <button type="button" onClick={() => setLap(to)}>{`Go to lap ${to}`}</button>;
}

/** Adds or removes a driver from the link's selection, as the pages' own pickers do. */
export function DriverToggle({ driver }: { driver: number }) {
  const { toggleDriver } = useUrlState();
  return <button type="button" onClick={() => toggleDriver(driver)}>{`Toggle driver ${driver}`}</button>;
}

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** A device that prefers dark (or light); `change` flips it and notifies listeners like a real media query. */
export function stubDevice(prefersDark: boolean) {
  let dark = prefersDark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() { return query === DARK_QUERY ? dark : false; },
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList);
  return {
    change(nextDark: boolean) {
      dark = nextDark;
      listeners.forEach((listener) => listener({ matches: nextDark, media: DARK_QUERY } as MediaQueryListEvent));
    },
  };
}

/** A `text/event-stream` Response of raw text, split into two chunks in the middle of a frame. */
export function sseText(text: string): Response {
  const bytes = new TextEncoder().encode(text);
  const cut = Math.floor(bytes.length / 2);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, cut));
      controller.enqueue(bytes.slice(cut));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

/** The streaming endpoint's answer: `event: <name>
data: <json>

` for each frame. */
export const sse = (frames: [string, unknown][]): Response =>
  sseText(frames.map(([event, data]) => `event: ${event}
data: ${JSON.stringify(data)}

`).join(""));

/** Opens a dropdown (the app's own Select) and picks an option by its name. */
export async function choose(trigger: HTMLElement, option: string | RegExp) {
  await userEvent.click(trigger);
  await userEvent.click(await screen.findByRole("option", { name: option }));
}
