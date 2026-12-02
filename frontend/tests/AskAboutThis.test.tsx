import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AskAboutThis } from "../src/components/assistant/AskAboutThis";
import { PreferencesProvider } from "../src/state/preferences";
import { AssistantProvider } from "../src/state/assistant";
import * as fx from "./api-fixtures";
import { sse, stubApi } from "./helpers";

afterEach(() => vi.unstubAllGlobals());

function renderButton(ui: React.ReactNode) {
  const api = stubApi({
    "/api/sessions": fx.sessions,
    "/api/sessions/11377": fx.sessionDetail,
    "/api/sessions/11377/drivers": fx.drivers,
    "/api/sessions/11377/state": fx.raceState30,
    "POST /api/ai/query/stream": async () => sse([["answer", fx.aiAnswer]]),
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/?drivers=3,63"]}>
        <PreferencesProvider><AssistantProvider>{ui}</AssistantProvider></PreferencesProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return api;
}

describe("AskAboutThis", () => {
  it("names the card and asks the comparison question with both drivers", async () => {
    const api = renderButton(<AskAboutThis card="comparison" driver="VER" other="LEC" drivers={[1, 16]} laps={[5, 7]} />);

    const button = await screen.findByRole("button", { name: "Ask the assistant about Laps compared" });
    await waitFor(() => expect(api.calls).toContain("/api/sessions/11377/state"));
    await userEvent.click(button);

    await waitFor(() => expect(api.posted.length).toBeGreaterThan(0));
    const body = api.posted.at(-1) as Record<string, unknown>;
    expect(body.question).toBe("Compare VER and LEC on the laps compared.");
    expect(body.card).toBe("comparison");
    expect(body.drivers).toEqual([1, 16]);
    expect(body.laps).toEqual([5, 7]);
  });

  it("fills the subject into the anomaly question", async () => {
    const api = renderButton(<AskAboutThis card="anomaly_detail" subject="VER lap 12 speed deficit" />);
    const button = await screen.findByRole("button", { name: "Ask the assistant about Anomaly" });
    await waitFor(() => expect(api.calls).toContain("/api/sessions/11377/state"));
    await userEvent.click(button);
    await waitFor(() => expect(api.posted.length).toBeGreaterThan(0));
    expect((api.posted.at(-1) as Record<string, unknown>).question).toBe("Explain this anomaly: VER lap 12 speed deficit.");
  });
});
