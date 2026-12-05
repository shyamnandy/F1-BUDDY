/**
 * A dropdown in the app's own look: a button that opens a frosted-glass listbox (portalled and positioned from the
 * button, so a card's overflow never clips it). Arrows, Home, End, Enter, Space, Escape and typing a letter work;
 * a click outside closes it. It stands in for the browser's <select>.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

export interface SelectOption {
  value: string;
  label: string;
}

interface Props {
  value: string;
  options: SelectOption[];
  onChange(value: string): void;
  /** The accessible name (or use `labelledBy` / `id` with a <label htmlFor>). */
  label?: string;
  id?: string;
  placeholder?: string;
  className?: string;
  /** "quiet": a soft filled pill with no outline, for filter bars. */
  variant?: "outlined" | "quiet";
}

const QUIET = "inline-flex min-h-10 items-center justify-between gap-2 rounded-full bg-seg px-3.5 text-left "
  + "text-[14px] font-medium text-fg transition-colors hover:bg-seg-on focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent";

const BUTTON = "inline-flex min-h-10 items-center justify-between gap-2 rounded-lg border border-field-line bg-card "
  + "px-2.5 text-left text-[13px] font-medium text-fg transition-colors hover:bg-seg "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

interface Place { left: number; width: number; top?: number; bottom?: number; maxHeight: number }

function place(button: HTMLElement): Place {
  const r = button.getBoundingClientRect();
  const below = window.innerHeight - r.bottom - 12;
  const above = r.top - 12;
  const width = Math.max(r.width, 168);
  const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
  return below >= 220 || below >= above
    ? { left, width, top: r.bottom + 6, maxHeight: Math.min(320, below) }
    : { left, width, bottom: window.innerHeight - r.top + 6, maxHeight: Math.min(320, above) };
}

export function Select({ value, options, onChange, label, id, placeholder = "Select", className = "", variant = "outlined" }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [at, setAt] = useState<Place | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const selected = options.findIndex((o) => o.value === value);

  const openList = () => {
    setActive(Math.max(selected, 0));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };
  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    close();
  };

  useLayoutEffect(() => {
    if (open && button.current) setAt(place(button.current));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!button.current?.contains(target) && !list.current?.contains(target)) close(false);
    };
    const away = () => close(false);
    // The page moving leaves the list floating in the wrong place, so it closes; the list's own scroll (to the chosen
    // option when it opens, or with the wheel) must not, or a long list scrolled to its pick closes as it opens.
    const scrolled = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Node && list.current?.contains(target))) close(false);
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", away);
    window.addEventListener("scroll", scrolled, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", away);
      window.removeEventListener("scroll", scrolled, true);
    };
  }, [open]);

  // Keep the highlighted row in view.
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, at]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (options.length === 0) return;
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openList();
      }
      return;
    }
    const move = (to: number) => { event.preventDefault(); setActive(Math.min(Math.max(to, 0), last)); };
    switch (event.key) {
      case "ArrowDown": return move(active + 1);
      case "ArrowUp": return move(active - 1);
      case "Home": return move(0);
      case "End": return move(last);
      case "Enter": case " ": event.preventDefault(); return choose(active);
      case "Escape": event.preventDefault(); event.stopPropagation(); return close();
      case "Tab": return close(false);
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
          const now = Date.now();
          const t = typed.current;
          t.text = now - t.at > 700 ? event.key : t.text + event.key;
          t.at = now;
          const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text.toLowerCase()));
          if (hit >= 0) setActive(hit);
        }
    }
  };

  const current = options[selected];
  return (
    <>
      <button ref={button} id={id} type="button" role="combobox" aria-label={label} aria-haspopup="listbox"
        aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? close() : openList())} onKeyDown={onKeyDown}
        className={`${variant === "quiet" ? QUIET : BUTTON} ${className}`}>
        <span className={`tabular truncate ${current ? "" : "text-muted"}`}>{current?.label ?? placeholder}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8}
          strokeLinecap="round" strokeLinejoin="round"
          className={`size-3.5 shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {open && at && createPortal(
        <ul ref={list} id={listId} role="listbox" aria-label={label}
          style={{ left: at.left, width: at.width, top: at.top, bottom: at.bottom, maxHeight: at.maxHeight }}
          className={`glass fixed z-[60] overflow-y-auto overscroll-contain rounded-xl p-1 text-fg transition duration-150 `
            + `ease-out starting:translate-y-1 starting:scale-[0.97] starting:opacity-0 `
            + `${at.top === undefined ? "origin-bottom" : "origin-top"}`}>
          {options.map((o, i) => (
            <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={i === selected}
              onPointerEnter={() => setActive(i)} onClick={() => choose(i)}
              className={`tabular flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 `
                + `text-[13px] font-medium ${i === active ? "bg-seg" : ""} ${i === selected ? "text-accent-ink" : ""}`}>
              <span className="truncate">{o.label}</span>
              {i === selected && (
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2}
                  strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0">
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
              )}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  );
}
