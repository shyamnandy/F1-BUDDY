/**
 * A frosted-glass tooltip for the icon rail: slides out to the right of the icon on hover or keyboard focus. It is
 * portalled and fixed (the nav scrolls, so a child tooltip would be clipped). The link keeps its aria-label; the
 * tip is decoration for sighted users.
 */
import { cloneElement, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";

interface Anchor { x: number; y: number }

export function RailTip({ label, children }: { label: string; children: ReactElement<Record<string, unknown>> }) {
  const [at, setAt] = useState<Anchor | null>(null);
  const show = (event: { currentTarget: Element }) => {
    const r = event.currentTarget.getBoundingClientRect();
    setAt({ x: r.right + 12, y: r.top + r.height / 2 });
  };
  const hide = () => setAt(null);
  return (
    <>
      {cloneElement(children, {
        onPointerEnter: show, onPointerLeave: hide, onFocus: show, onBlur: hide,
      })}
      {at && createPortal(
        <span aria-hidden="true" style={{ left: at.x, top: at.y }}
          className="glass pointer-events-none fixed z-[70] -translate-y-1/2 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold text-fg transition duration-150 ease-out starting:-translate-x-2 starting:opacity-0">
          {label}
        </span>,
        document.body,
      )}
    </>
  );
}
