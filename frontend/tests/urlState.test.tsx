import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { PreferencesProvider } from "../src/state/preferences";
import { useUrlState } from "../src/state/urlState";
import { LocationProbe } from "./helpers";

function Harness() {
  const { session, lap, drivers, setSession, setLap, toggleDriver } = useUrlState();
  return (
    <div>
      <p data-testid="session">{session ?? "none"}</p>
      <p data-testid="lap">{lap ?? "none"}</p>
      <p data-testid="drivers">{drivers.join(",") || "none"}</p>
      <button type="button" onClick={() => setSession(9999)}>Session 9999</button>
      <button type="button" onClick={() => setLap(31)}>Lap 31</button>
      <button type="button" onClick={() => setLap(undefined)}>No lap</button>
      {[3, 63, 16].map((n) => (
        <button key={n} type="button" onClick={() => toggleDriver(n)}>Driver {n}</button>
      ))}
    </div>
  );
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <Harness />
        <LocationProbe />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

const text = (id: string) => screen.getByTestId(id).textContent;
const location = () => screen.getByTestId("location");
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("url state", () => {
  it("reads session, lap and drivers from the link", () => {
    renderAt("/?session=11377&lap=30&drivers=3,63");
    expect(text("session")).toBe("11377");
    expect(text("lap")).toBe("30");
    expect(text("drivers")).toBe("3,63");
  });

  it("changes the lap without adding a history entry", async () => {
    renderAt("/?session=11377&lap=30");
    await click("Lap 31");
    expect(text("lap")).toBe("31");
    expect(location()).toHaveTextContent("?session=11377&lap=31");
    expect(location()).toHaveAttribute("data-nav", "REPLACE");

    await click("No lap");
    expect(text("lap")).toBe("none");
    expect(location()).toHaveTextContent("?session=11377");
  });

  it("keeps at most two drivers, dropping the oldest", async () => {
    renderAt("/?session=11377");
    await click("Driver 3");
    await click("Driver 63");
    await click("Driver 16");
    expect(text("drivers")).toBe("63,16");
    expect(location()).toHaveTextContent("?session=11377&drivers=63,16");
    expect(location()).toHaveAttribute("data-nav", "PUSH");

    await click("Driver 63");
    expect(text("drivers")).toBe("16");
  });

  it("clears the lap and drivers when the session changes", async () => {
    renderAt("/?session=11377&lap=30&drivers=3,63&persona=engineer");
    await click("Session 9999");
    expect(text("session")).toBe("9999");
    expect(text("lap")).toBe("none");
    expect(text("drivers")).toBe("none");
    expect(location()).toHaveTextContent("?session=9999&persona=engineer");
    expect(location()).toHaveAttribute("data-nav", "PUSH");
  });

  it("ignores malformed values", () => {
    renderAt("/?session=12x&lap=abc&drivers=x,3,-4,1.5");
    expect(text("session")).toBe("none");
    expect(text("lap")).toBe("none");
    expect(text("drivers")).toBe("3");
  });
});
