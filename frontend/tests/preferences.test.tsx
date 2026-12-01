import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { PreferencesProvider, usePersona, useTheme } from "../src/state/preferences";
import { LocationProbe, stubDevice } from "./helpers";

function Harness() {
  const { theme, toggleTheme } = useTheme();
  const { persona, setPersona } = usePersona();
  return (
    <div>
      <p data-testid="theme">{theme}</p>
      <p data-testid="persona">{persona}</p>
      <button type="button" onClick={toggleTheme}>Switch theme</button>
      <button type="button" onClick={() => setPersona("engineer")}>Race Engineer</button>
      <button type="button" onClick={() => setPersona("fan")}>Fan</button>
    </div>
  );
}

function renderAt(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <Harness />
        <LocationProbe />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

const pageTheme = () => document.documentElement.dataset.theme;
const search = () => screen.getByTestId("location");

describe("theme", () => {
  it("follows the device until the user flips it, then remembers", async () => {
    const device = stubDevice(true);
    const { unmount } = renderAt();
    expect(pageTheme()).toBe("dark");

    act(() => device.change(false));
    expect(pageTheme()).toBe("light");
    act(() => device.change(true));
    expect(pageTheme()).toBe("dark");

    await userEvent.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(pageTheme()).toBe("light");
    expect(localStorage.getItem("ti.theme")).toBe("light");
    act(() => device.change(false));
    act(() => device.change(true));
    expect(pageTheme()).toBe("light");

    unmount();
    renderAt();
    expect(pageTheme()).toBe("light");
  });

  it("lets a link force a theme", () => {
    stubDevice(true);
    renderAt("/?theme=light");
    expect(pageTheme()).toBe("light");
    expect(screen.getByTestId("theme")).toHaveTextContent("light");
  });

  it("keeps working when storage throws", async () => {
    const blocked = () => { throw new DOMException("The operation is insecure.", "SecurityError"); };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    stubDevice(false);
    renderAt();
    expect(pageTheme()).toBe("light");

    await userEvent.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(pageTheme()).toBe("dark");
    await userEvent.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(pageTheme()).toBe("light");

    await userEvent.click(screen.getByRole("button", { name: "Race Engineer" }));
    expect(screen.getByTestId("persona")).toHaveTextContent("engineer");
    expect(search()).toHaveTextContent("persona=engineer");
  });
});

describe("persona", () => {
  it("is Fan on a first visit", () => {
    renderAt();
    expect(screen.getByTestId("persona")).toHaveTextContent("fan");
  });

  it("prefers the link over the remembered choice", () => {
    localStorage.setItem("ti.persona", "engineer");
    const { unmount } = renderAt("/?persona=fan");
    expect(screen.getByTestId("persona")).toHaveTextContent("fan");

    unmount();
    renderAt();
    expect(screen.getByTestId("persona")).toHaveTextContent("engineer");
  });

  it("remembers a switch and puts it in the link", async () => {
    renderAt("/?session=11377");
    await userEvent.click(screen.getByRole("button", { name: "Race Engineer" }));

    expect(screen.getByTestId("persona")).toHaveTextContent("engineer");
    expect(localStorage.getItem("ti.persona")).toBe("engineer");
    expect(search()).toHaveTextContent("?session=11377&persona=engineer");
    expect(search()).toHaveAttribute("data-nav", "REPLACE");
  });
});
