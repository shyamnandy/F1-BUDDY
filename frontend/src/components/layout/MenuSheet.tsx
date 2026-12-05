/**
 * Below lg, the top bar's links live in a sheet from the left (spec §7.3): the same groups as the menus, then the
 * persona switch and the theme. Modal: focus starts on the current page, Escape, the backdrop, a link or growing past
 * lg closes it, and focus goes back to what opened it (the menu button's id is the fallback: Safari doesn't focus a
 * clicked button).
 */
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router";

import { F1Logo } from "./F1Logo";
import { navEntries, type NavItem } from "./nav";
import { MENU_TOGGLE_ID, PersonaSwitch, ROUND, ThemeButton } from "./TopNav";

const LINK = "flex min-h-11 items-center rounded-lg px-3 text-[15px] text-fg transition-colors hover:bg-panel "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:bg-panel";

function Sheet({ onClose }: { onClose(): void }) {
  const { search } = useLocation();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // What had focus when the sheet opened, read once (StrictMode runs effects twice, after focus has moved).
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

  const link = (item: NavItem) => (
    <NavLink key={item.to} to={{ pathname: item.to, search }} end={item.end} onClick={onClose} className={LINK}>
      {item.label}
    </NavLink>
  );

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[300px] max-w-[88vw] flex-col overflow-y-auto bg-bg p-4 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <F1Logo className="w-24" sizes="96px" />
          <button type="button" aria-label="Close menu" onClick={onClose} className={ROUND}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
              strokeLinecap="round" className="size-5">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav className="flex flex-col gap-0.5">
          {navEntries().map((entry) => entry.kind === "link" ? link(entry.item) : (
            <div key={entry.label} className="mt-3 flex flex-col gap-0.5">
              <p className="px-3 pb-1 text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted">{entry.label}</p>
              {entry.items.map(link)}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4">
          <PersonaSwitch />
          <ThemeButton />
        </div>
      </div>
    </div>
  );
}

export function MenuSheet({ open, onClose }: { open: boolean; onClose(): void }) {
  return open ? <Sheet onClose={onClose} /> : null;
}
