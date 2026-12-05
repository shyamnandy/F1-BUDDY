/**
 * The sidebar (spec §7.1): the logo, the page links and Admin at the bottom. From lg it is a 72 px icon rail: the
 * labels are hidden visually (they stay the links' names) and a frosted tooltip names the icon on hover or focus.
 * Below lg a drawer opened from the top bar's menu button shows icons with labels. Links keep the race, persona and lap, and each page its own drivers; the
 * filled pill and aria-current mark the page you're on.
 */
import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";

import { usePageSearch } from "../../state/pageDrivers";

import { F1Logo } from "./F1Logo";
import { NavIcon } from "./icons";
import { NAV, type NavItem } from "./nav";
import { RailTip } from "./RailTip";

/** The top bar's menu button: where focus goes back to when the drawer closes. */
export const MENU_TOGGLE_ID = "menu-toggle";

const LINK = "flex items-center rounded-xl text-[14px] font-medium transition-colors "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function PageLink({ item, search, rail, onNavigate }:
  { item: NavItem; search: string; rail: boolean; onNavigate?(): void }) {
  // `search` is this page's link query: the race, persona and lap, with the target page's own drivers.
  const link = (
    <NavLink to={{ pathname: item.to, search }} end={item.end} aria-label={item.label} onClick={onNavigate}
      className={({ isActive }) =>
        `${LINK} ${rail ? "mx-auto size-11 justify-center" : "min-h-10 gap-3 px-3"} `
        + (isActive ? "bg-accent-fill text-on-accent" : "text-fg hover:bg-seg")}>
      <NavIcon name={item.icon} className={rail ? "size-[22px]" : "size-5"} />
      <span className={rail ? "sr-only" : ""}>{item.label}</span>
    </NavLink>
  );
  return rail ? <RailTip label={item.label}>{link}</RailTip> : link;
}

function PageLinks({ rail, onNavigate }: { rail: boolean; onNavigate?(): void }) {
  const searchFor = usePageSearch();  // the race, persona and lap travel; each page keeps its own drivers
  return (
    <nav aria-label="Pages" className={`flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pb-4 ${rail ? "px-3" : "px-3"}`}>
      {NAV.filter((item) => !item.bottom).map((item) => (
        <PageLink key={item.to} item={item} search={searchFor(item.to)} rail={rail} onNavigate={onNavigate} />
      ))}
      <div className="mt-auto flex flex-col gap-1.5 border-t border-line pt-3">
        {NAV.filter((item) => item.bottom).map((item) => (
          <PageLink key={item.to} item={item} search={searchFor(item.to)} rail={rail} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  );
}

const CLOSE = "inline-flex size-10 items-center justify-center rounded-full text-fg hover:bg-seg "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/** Below lg: a modal drawer. Escape, the backdrop, a link or growing past lg close it; focus goes back on close. */
function Drawer({ onClose }: { onClose(): void }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // What had focus when the drawer opened, read once (StrictMode runs effects twice, after focus has moved). Safari
  // doesn't focus a clicked button, so that may be the body: the menu button's id is the fallback.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  useEffect(() => {
    const target = panel.current?.querySelector<HTMLElement>('a[aria-current="page"]')
      ?? panel.current?.querySelector<HTMLElement>("a, button");
    target?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    const wide = window.matchMedia("(min-width: 64rem)");
    const onWide = (event: MediaQueryListEvent) => {
      if (event.matches) close.current();
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      const back = opener && opener !== document.body && opener.isConnected ? opener
        : document.getElementById(MENU_TOGGLE_ID);
      back?.focus();
    };
  }, [opener]);

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[264px] max-w-[85vw] flex-col bg-strip shadow-xl">
        <div className="flex items-center justify-between px-4 py-4">
          <F1Logo className="w-32" sizes="128px" />
          <button type="button" aria-label="Close menu" onClick={onClose} className={CLOSE}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
              strokeLinecap="round" className="size-5">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <PageLinks rail={false} onNavigate={onClose} />
      </div>
    </div>
  );
}

export function Sidebar({ open, onClose }: { open: boolean; onClose(): void }) {
  return (
    <>
      <aside className="sticky top-0 hidden h-screen flex-col glass-panel border-r border-line lg:flex">
        <div className="flex justify-center px-2 pb-6 pt-6">
          <F1Logo className="w-[52px]" sizes="52px" />
        </div>
        <PageLinks rail />
      </aside>
      {open && <Drawer onClose={onClose} />}
    </>
  );
}
