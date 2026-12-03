import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { LockedCard } from "../src/components/ui/LockedCard";
import * as fx from "./api-fixtures";
import { LocationProbe, stubApi } from "./helpers";

describe("LockedCard", () => {
  it("names the card, says when it is revealed and switches to the full race", async () => {
    stubApi({
      "/api/sessions": fx.sessions,
      "/api/sessions/11377": fx.sessionDetail,
      "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 },
      "/api/replay/status": fx.replayStatus,
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/?drivers=3"]}>
          <LockedCard title="Result" />
          <LocationProbe />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const card = screen.getByRole("region", { name: "Result" });
    expect(card).toHaveTextContent("Revealed at the chequered flag");
    await userEvent.click(within(card).getByRole("button", { name: "Show full race" }));
    expect(screen.getByTestId("location")).toHaveTextContent("view=full");
    expect(screen.getByTestId("location")).toHaveTextContent("drivers=3");  // the rest of the link stays
  });
});
