/**
 * The top bar (spec §7.3), sticky over every page: the car and "F1 Buddy" on the left; Overview, the Analysis and
 * Pipeline menus and Assistant in the middle (from lg; below that a menu button opens the sheet); the persona switch,
 * the theme button and the orange Ask Buddy button on the right. A hairline appears under it once the page scrolls.
 */
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import type { Persona } from "../../api/types";
import { ASSISTANT_PANEL_ID, ASSISTANT_TOGGLE_ID, useDocked, useOptionalAssistant, useSummonAssistant } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { usePersona, useTheme } from "../../state/preferences";
import { Eyebrow } from "../ui/Eyebrow";
import { SegmentedControl } from "../ui/SegmentedControl";
import { TRACK_STATUS } from "../race/trackStatus";
import { F1Logo } from "./F1Logo";
import { NavIcon } from "./icons";
import { NAV_ITEM, NavMenu } from "./NavMenu";
import { navEntries, pageMeta } from "./nav";

/** The menu button: where focus goes back to when the sheet closes. */
export const MENU_TOGGLE_ID = "menu-toggle";

export const PERSONAS: { value: Persona; label: string }[] = [
  { value: "fan", label: "Fan" },
  { value: "engineer", label: "Race Engineer" },
];

export const ROUND = "inline-flex size-10 items-center justify-center rounded-lg text-fg transition-colors "
  + "hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export const ORANGE_BUTTON = "inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-[14px] "
  + "font-medium text-on-accent transition-[filter] hover:brightness-95 focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const ICON = { "aria-hidden": true, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6,
  strokeLinecap: "round", strokeLinejoin: "round", className: "size-[18px]" } as const;

export function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme} className={ROUND}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
      {theme === "dark"
        ? <svg {...ICON}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        : <svg {...ICON}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>}
    </button>
  );
}

export function PersonaSwitch() {
  const { persona, setPersona } = usePersona();
  return <SegmentedControl label="Persona" options={PERSONAS} value={persona} onChange={setPersona} />;
}

/** The Analysis menu's third column: the race at the lap on screen, from the state the page already holds. */
function LiveTile() {
  const race = useDashboard().state.data;
  const leader = race?.order.find((r) => !r.retired);
  return (
    <div className="flex h-full flex-col justify-between rounded-xl bg-linear-to-b from-contrast-bg to-contrast-bg-2 p-4 text-contrast-fg">
      <Eyebrow className="text-contrast-muted">At this lap</Eyebrow>
      <div className="mt-6">
        <p className="tabular text-[34px] font-light leading-none tracking-[-0.02em]">
          {race && race.lap > 0 ? race.lap : "—"}
          <span className="text-[16px] text-contrast-muted">{` / ${race?.total_laps || "—"}`}</span>
        </p>
        <p className="mt-2 text-[13px] text-contrast-muted">
          {leader ? `${leader.acronym ?? leader.driver_number} leads` : "No running order yet"}
          {race ? ` · ${TRACK_STATUS[race.track_status.status].label}` : ""}
        </p>
      </div>
    </div>
  );
}

export function TopNav({ onMenu }: { onMenu(): void }) {
  const { pathname, search } = useLocation();
  const page = pageMeta(pathname);
  const assistant = useOptionalAssistant();
  const summon = useSummonAssistant();
  const docked = useDocked();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    document.title = `${page.title} · F1 Buddy`;
  }, [page.title]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`sticky top-0 z-40 border-b bg-bg/90 backdrop-blur-md transition-colors ${scrolled ? "border-line" : "border-transparent"}`}>
      <div className="flex h-16 items-center gap-2 px-4 sm:px-6">
        <button id={MENU_TOGGLE_ID} type="button" aria-label="Open menu" onClick={onMenu} className={`${ROUND} -ml-2 lg:hidden`}>
          <NavIcon name="menu" />
        </button>
        <Link to={{ pathname: "/", search }} aria-label="F1 Buddy, race overview"
          className="mr-4 flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          <F1Logo className="w-14" sizes="56px" />
          <span aria-hidden="true" className="hidden text-[17px] font-medium tracking-[-0.01em] sm:inline">F1 Buddy</span>
        </Link>
        <nav aria-label="Pages" className="hidden items-center gap-0.5 lg:flex">
          {navEntries().map((entry) => entry.kind === "link" ? (
            <NavLink key={entry.item.to} to={{ pathname: entry.item.to, search }} end={entry.item.end}
              className={`${NAV_ITEM} aria-[current=page]:bg-panel`}>
              {entry.item.label}
            </NavLink>
          ) : (
            <NavMenu key={entry.label} label={entry.label} items={entry.items}
              extra={entry.label === "Analysis" ? <LiveTile /> : undefined} />
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="hidden sm:block"><PersonaSwitch /></div>
          <ThemeButton />
          {assistant && !assistant.fullPage && (
            <button id={ASSISTANT_TOGGLE_ID} type="button" aria-controls={ASSISTANT_PANEL_ID}
              aria-expanded={docked ? undefined : assistant.open} onClick={summon} className={`${ORANGE_BUTTON} ml-1`}>
              Ask Buddy
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
