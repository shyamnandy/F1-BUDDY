/**
 * The sidebar (spec §7.1): the logo, the page links with their icons and Admin at the bottom. 232 px with labels
 * from xl, a 72 px icon rail at lg (the label is the link's name and its tooltip), and below lg a drawer opened from
 * the top bar's menu button. Links keep the query string; the filled pill and aria-current mark the page you're on.
 */
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router";

import { NavIcon } from "./icons";
import { Logo } from "./Logo";
import { NAV, type NavItem } from "./nav";

/** The top bar's menu button: where focus goes back to when the drawer closes. */
export const MENU_TOGGLE_ID = "menu-toggle";

const LINK = "flex min-h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition-colors "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/** In the rail (lg up to xl) the label is hidden visually and the icon is centred. */
const RAIL = "lg:max-xl:justify-center lg:max-xl:px-0";

function PageLink({ item, search, rail, onNavigate }:
  { item: NavItem; search: string; rail: boolean; onNavigate?(): void }) {
  return (
    <NavLink to={{ pathname: item.to, search }} end={item.end} aria-label={item.label} title={item.label}
      onClick={onNavigate}
      className={({ isActive }) =>
        `${LINK} ${rail ? RAIL : ""} ${isActive ? "bg-accent-fill text-white" : "text-fg hover:bg-seg"}`}>
      <NavIcon name={item.icon} />
      <span className={rail ? "lg:max-xl:sr-only" : ""}>{item.label}</span>
    </NavLink>
  );
}

function PageLinks({ rail, onNavigate }: { rail: boolean; onNavigate?(): void }) {
  const { search } = useLocation();  // the links keep the race, persona, lap and drivers
  return (
    <nav aria-label="Pages" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
      {NAV.filter((item) => !item.bottom).map((item) => (
        <PageLink key={item.to} item={item} search={search} rail={rail} onNavigate={onNavigate} />
      ))}
      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
        {NAV.filter((item) => item.bottom).map((item) => (
          <PageLink key={item.to} item={item} search={search} rail={rail} onNavigate={onNavigate} />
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
          <Logo />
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
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-strip lg:flex">
        <div className="flex px-5 py-5 lg:max-xl:justify-center lg:max-xl:px-0">
          <Logo wordmarkClass="lg:max-xl:sr-only" />
        </div>
        <PageLinks rail />
      </aside>
      {open && <Drawer onClose={onClose} />}
    </>
  );
}
