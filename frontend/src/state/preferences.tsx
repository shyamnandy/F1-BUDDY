/**
 * Theme ("Pit Wall" dark, "Paddock" light) and persona (Fan, Race Engineer) for the visit (spec §13).
 * A link wins, then the remembered choice, then the device (theme) or Fan (persona). Storage may throw
 * (Safari private mode, blocked site data): the switches then still work, for this visit only.
 * Must sit inside the router: the persona lives in the link so a shared URL opens the same view.
 */
import {
  createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

import type { Persona } from "../api/types";
import { useUpdateSearch } from "./urlState";

export type Theme = "light" | "dark";

const THEME_KEY = "ti.theme";
const PERSONA_KEY = "ti.persona";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** localStorage[key], or null when it is missing or storage is unavailable. Never throws. */
export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Remembers a value if storage allows it. Never throws: a blocked store just forgets on reload. */
export function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage is blocked; the in-memory choice still holds for this visit.
  }
}

const asTheme = (value: string | null): Theme | undefined =>
  value === "light" || value === "dark" ? value : undefined;
const asPersona = (value: string | null): Persona | undefined =>
  value === "fan" || value === "engineer" ? value : undefined;

function deviceTheme(): Theme {
  try {
    return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
  } catch {
    return "light";  // no matchMedia: the stylesheet's default (Paddock)
  }
}

function subscribeDevice(onChange: () => void): () => void {
  try {
    const query = window.matchMedia(DARK_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  } catch {
    return () => {};
  }
}

interface Preferences {
  theme: Theme;
  toggleTheme(): void;
  persona: Persona;
  setPersona(persona: Persona): void;
}

const PreferencesContext = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const update = useUpdateSearch();
  const params = new URLSearchParams(location.search);
  const linkTheme = asTheme(params.get("theme"));
  const linkPersona = asPersona(params.get("persona"));

  // An explicit theme (a link, or one the user flipped before) stops the page following the device.
  const [chosenTheme, setChosenTheme] = useState<Theme | undefined>(() => linkTheme ?? asTheme(readStored(THEME_KEY)));
  const device = useSyncExternalStore(subscribeDevice, deviceTheme);
  const theme = chosenTheme ?? device;

  // The link is the source of truth while it names a persona; otherwise the last choice this visit.
  const [chosenPersona, setChosenPersona] = useState<Persona>(
    () => linkPersona ?? asPersona(readStored(PERSONA_KEY)) ?? "fan");
  const persona = linkPersona ?? chosenPersona;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const hasLinkTheme = linkTheme !== undefined;
  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setChosenTheme(next);
    writeStored(THEME_KEY, next);
    // A forced ?theme= would otherwise override the user's own choice on reload and in links they share.
    if (hasLinkTheme) update((p) => p.delete("theme"), { replace: true });
  }, [theme, hasLinkTheme, update]);

  const setPersona = useCallback((next: Persona) => {
    setChosenPersona(next);
    writeStored(PERSONA_KEY, next);
    update((p) => p.set("persona", next), { replace: true });
  }, [update]);

  const value = useMemo(() => ({ theme, toggleTheme, persona, setPersona }),
    [theme, toggleTheme, persona, setPersona]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

function usePreferences(): Preferences {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error("useTheme and usePersona need a PreferencesProvider inside the router.");
  return preferences;
}

export function useTheme(): { theme: Theme; toggleTheme(): void } {
  const { theme, toggleTheme } = usePreferences();
  return { theme, toggleTheme };
}

export function usePersona(): { persona: Persona; setPersona(persona: Persona): void } {
  const { persona, setPersona } = usePreferences();
  return { persona, setPersona };
}
