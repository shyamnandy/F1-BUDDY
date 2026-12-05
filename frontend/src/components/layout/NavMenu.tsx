/**
 * One of the top bar's dropdowns (spec §7.3): a disclosure button and a card of links, each with its one-line
 * subtitle, plus an optional third column. A click toggles it; a mouse hovering opens it after a moment and leaving
 * closes it; Enter, Space or Arrow Down from the keyboard opens it on its first link, the arrows move between links,
 * Escape closes it and returns to the button, and clicking outside or tabbing away closes it. Links keep the query
 * string; the menu holding the current page is marked.
 */
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router";

import { pageMeta, type NavItem } from "./nav";

const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 200;

export const NAV_ITEM = "inline-flex h-10 items-center gap-1 rounded-lg px-3 text-[14px] text-fg transition-colors "
  + "hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function NavMenu({ label, items, extra }: { label: string; items: NavItem[]; extra?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [focusFirst, setFocusFirst] = useState(false);
  const { pathname, search } = useLocation();
  const id = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const byHover = useRef(false);
  const current = items.some((item) => item.to === pageMeta(pathname).to);

  const links = () => [...(wrapper.current?.querySelectorAll<HTMLAnchorElement>("[data-menu-panel] a") ?? [])];
  const close = (refocus = false) => {
    window.clearTimeout(timer.current);
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open || !focusFirst) return;
    links()[0]?.focus();
    setFocusFirst(false);
  }, [open, focusFirst]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: globalThis.PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hover = (next: boolean) => (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    // Entering a menu that is already open only cancels a pending close: it must never re-open one a click closed.
    if (next && open) return;
    timer.current = window.setTimeout(() => {
      if (next) byHover.current = true;
      setOpen(next);
    }, next ? HOVER_OPEN_MS : HOVER_CLOSE_MS);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const list = links();
    const at = list.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close(true);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setFocusFirst(true);
      } else list[(at + 1) % list.length]?.focus();
    } else if (event.key === "ArrowUp" && open && at >= 0) {
      event.preventDefault();
      list[(at - 1 + list.length) % list.length]?.focus();
    }
  };

  // Tabbing out of the menu closes it.
  const onBlur = (event: FocusEvent) => {
    if (open && !wrapper.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
  };

  return (
    <div ref={wrapper} className="relative" onPointerEnter={hover(true)} onPointerLeave={hover(false)}
      onKeyDown={onKeyDown} onBlur={onBlur}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={id} data-current={current || undefined}
        className={`${NAV_ITEM} data-current:bg-panel`}
        onClick={(event) => {
          window.clearTimeout(timer.current);
          // A hover already opened it: the click keeps it open rather than closing it under the pointer.
          if (open && byHover.current) byHover.current = false;
          else setOpen(!open);
          if (event.detail === 0 && !open) setFocusFirst(true);  // opened from the keyboard
        }}>
        {label}
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}
          strokeLinecap="round" strokeLinejoin="round"
          className={`size-3.5 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div id={id} data-menu-panel
          className="absolute left-0 top-full z-50 mt-2 flex gap-6 rounded-2xl border border-line bg-card p-5 text-fg shadow-[0_24px_48px_-20px_rgba(58,42,32,.35)] motion-safe:animate-fade">
          <div className="w-64">
            <p className="mb-2 px-3 text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
            <ul className="space-y-0.5">
              {items.map((item) => (
                <li key={item.to}>
                  <NavLink to={{ pathname: item.to, search }} end={item.end} aria-label={item.label}
                    onClick={() => close()}
                    className="block rounded-lg px-3 py-2 transition-colors hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:bg-panel">
                    <span className="block text-[14px] font-medium">{item.label}</span>
                    <span className="block text-[12.5px] text-muted">{item.subtitle}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
          {extra && <div className="w-56 shrink-0">{extra}</div>}
        </div>
      )}
    </div>
  );
}
