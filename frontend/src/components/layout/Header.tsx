/**
 * The header (spec §5.4): persona switch, session picker and driver dropdown on the left; the brand, the
 * assistant button (below xl, where the panel is a drawer) and the theme button on the right. The page links
 * (including Admin) sit in their own row below.
 */
import { NavLink, useLocation } from "react-router";

import type { Persona } from "../../api/types";
import { useDrivers, useSessions } from "../../hooks/queries";
import { ASSISTANT_PANEL_ID, ASSISTANT_TOGGLE_ID, useOptionalAssistant } from "../../state/assistant";
import { usePersona, useTheme } from "../../state/preferences";
import { useUrlState } from "../../state/urlState";
import { sessionLabel } from "../../utils/labels";
import { Sparkle } from "../assistant/AskAboutThis";
import { DriverSelect, selectClass } from "../race/DriverSelect";
import { NAV } from "./nav";
import { SegmentedControl } from "../ui/SegmentedControl";

const PERSONAS: { value: Persona; label: string }[] = [
  { value: "fan", label: "Fan" },
  { value: "engineer", label: "Race Engineer" },
];

const THEME_BUTTON = "inline-flex size-10 items-center justify-center rounded-full text-fg transition-colors "
  + "hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

// Below xl only: from there the assistant is docked beside the cards and always in view.
const ASSISTANT_BUTTON = "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3 "
  + "text-[13px] font-semibold text-accent-ink transition-colors hover:bg-bubble focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent xl:hidden";

const NAV_LINK = "inline-flex min-h-10 items-center rounded-full px-3 text-[13px] font-semibold transition-colors "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/** The filled pill is the page you're on; the colour never carries it alone (aria-current says it too). */
const navClass = ({ isActive }: { isActive: boolean }) =>
  `${NAV_LINK} ${isActive ? "bg-accent-fill text-white" : "text-fg hover:bg-seg"}`;

const ICON = { "aria-hidden": true, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8,
  strokeLinecap: "round", strokeLinejoin: "round", className: "size-[18px]" } as const;

const Sun = () => (
  <svg {...ICON}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const Moon = () => (
  <svg {...ICON}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

export function Header({ sessionKey }: { sessionKey?: number }) {
  const { persona, setPersona } = usePersona();
  const { theme, toggleTheme } = useTheme();
  const { drivers: selected, setSession, toggleDriver } = useUrlState();
  const sessions = useSessions().data?.items ?? [];
  const drivers = useDrivers(sessionKey).data ?? [];
  const assistant = useOptionalAssistant();
  const { search } = useLocation();  // the links keep the race, persona, lap and drivers

  return (
    <header className="border-b border-line bg-strip">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6">
        <SegmentedControl label="Persona" options={PERSONAS} value={persona} onChange={setPersona} />
        <select
          aria-label="Session"
          className={selectClass}
          value={sessionKey ?? ""}
          disabled={sessions.length === 0}
          onChange={(e) => setSession(Number(e.target.value))}
        >
          {sessions.map((s) => (
            <option key={s.session_key} value={s.session_key}>{sessionLabel(s)}</option>
          ))}
        </select>
        <DriverSelect drivers={drivers} selected={selected} onToggle={toggleDriver} />
        <div className="ml-auto flex items-center gap-1">
          {/* Phones need the row for the controls; the heading stays for screen readers. */}
          <h1 className="sr-only text-[13px] font-semibold tracking-wide text-muted sm:not-sr-only sm:px-2">
            Telemetry Intelligence
          </h1>
          {assistant && !assistant.fullPage && (
            <button id={ASSISTANT_TOGGLE_ID} type="button" aria-expanded={assistant.open}
              aria-controls={ASSISTANT_PANEL_ID} onClick={() => assistant.setOpen(!assistant.open)}
              className={ASSISTANT_BUTTON}>
              <Sparkle className="size-4" />
              Assistant
            </button>
          )}
          <button
            type="button"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={toggleTheme}
            className={THEME_BUTTON}
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>
        </div>
      </div>
      <nav aria-label="Pages" className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-1 px-4 sm:flex-nowrap sm:overflow-x-auto py-1.5 sm:px-6">
        {NAV.map((item) => (
          <NavLink key={item.to} to={{ pathname: item.to, search }} end={item.end}
            className={({ isActive }) => `${navClass({ isActive })} shrink-0 whitespace-nowrap`}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
