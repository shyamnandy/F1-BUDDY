/**
 * The top bar (spec §7.1), at the top of the middle column: the page title, its one-line subtitle and the status
 * chip on the left; the Live / Full race switch, the persona switch, the theme button, the assistant button (below xl, where the panel is a
 * drawer) and the menu button (below lg, where the sidebar is a drawer) on the right. The session is the one the
 * app picks (the URL's `session` still works); drivers are chosen on the pages themselves.
 */
import { useLocation } from "react-router";

import type { Persona } from "../../api/types";
import { useReplayStatus } from "../../hooks/queries";
import { ASSISTANT_PANEL_ID, ASSISTANT_TOGGLE_ID, useOptionalAssistant } from "../../state/assistant";
import { usePersona, useTheme } from "../../state/preferences";
import { useDashboard } from "../../state/dashboard";
import { Sparkle } from "../assistant/AskAboutThis";
import { SegmentedControl } from "../ui/SegmentedControl";
import { NavIcon } from "./icons";
import { pageMeta } from "./nav";
import { MENU_TOGGLE_ID } from "./Sidebar";
import { StatusChip } from "./StatusChip";
import { ViewSwitch } from "./ViewSwitch";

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

export function Header({ onMenu }: { onMenu(): void }) {
  const { persona, setPersona } = usePersona();
  const { theme, toggleTheme } = useTheme();
  const assistant = useOptionalAssistant();
  const page = pageMeta(useLocation().pathname);
  const { session, state } = useDashboard();
  const status = useReplayStatus().data;

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-4 pb-2">
      <button id={MENU_TOGGLE_ID} type="button" aria-label="Open menu" onClick={onMenu} className={`${THEME_BUTTON} -ml-2 lg:hidden`}>
        <NavIcon name="menu" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-[22px] font-bold leading-tight tracking-tight">{page.title}</h1>
          <StatusChip status={status} state={state.data} session={session.data} />
        </div>
        <p className="mt-0.5 text-[13px] text-muted">{page.subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <ViewSwitch />
        <SegmentedControl label="Persona" options={PERSONAS} value={persona} onChange={setPersona} />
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
    </header>
  );
}
