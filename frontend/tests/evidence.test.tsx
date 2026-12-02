import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { useDrivers } from "../src/hooks/queries";
import { useDashboard } from "../src/state/dashboard";
import { useEvidence } from "../src/state/evidence";
import * as fx from "./api-fixtures";
import { useLocation } from "react-router";
import { LocationProbe, renderApp, stubApi } from "./helpers";

const routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": [
    ...fx.drivers,
    { driver_number: 12, name_acronym: "ANT", full_name: "Kimi ANTONELLI", broadcast_name: "K ANTONELLI",
      team_name: "Mercedes", team_colour: "00D7B6", headshot_url: null },
  ],
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

function PathProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

function Probe({ evidence }: { evidence: Parameters<ReturnType<typeof useEvidence>>[0] }) {
  const follow = useEvidence();
  const { sessionKey, session } = useDashboard();
  const roster = useDrivers(sessionKey).data;
  if (!roster || !session.data) return null;  // follow only once the roster and lap count are known
  return <button type="button" onClick={() => follow(evidence)}>go</button>;
}

async function follow(evidence: Parameters<ReturnType<typeof useEvidence>>[0]) {
  stubApi(routes);
  renderApp("/?persona=engineer", <><Probe evidence={evidence} /><LocationProbe /></>);
  await userEvent.click(await screen.findByRole("button", { name: "go" }));
  return screen.getByTestId("location").textContent;
}

describe("useEvidence", () => {
  it("applies a takeaway's lap and drivers to the link", async () => {
    const search = await follow({ kind: "driver", lap: 1, drivers: [12], anomaly_id: null });
    expect(search).toContain("lap=1");
    expect(search).toContain("drivers=12");
  });

  it("ignores evidence outside the session", async () => {
    const search = await follow({ kind: "driver", lap: 99, drivers: [7, 3], anomaly_id: null });
    expect(search).toContain("lap=51");
    expect(search).toContain("drivers=3");
    expect(search).not.toContain("7");
  });

  it("takes anomaly evidence to the anomaly's page, with the lap and cars set, in one history entry", async () => {
    stubApi(routes);
    renderApp("/?persona=engineer", <>
      <Probe evidence={{ kind: "anomaly", lap: 27, drivers: [3], anomaly_id: "abc-123" }} /><PathProbe /><LocationProbe />
    </>);
    await userEvent.click(await screen.findByRole("button", { name: "go" }));
    expect(screen.getByTestId("path")).toHaveTextContent("/anomalies/abc-123");
    const probe = screen.getByTestId("location");
    expect(probe.textContent).toContain("persona=engineer");
    expect(probe.textContent).toContain("lap=27");
    expect(probe.textContent).toContain("drivers=3");
    expect(probe.dataset.nav).toBe("PUSH");
  });
});
