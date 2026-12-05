/**
 * The top of the Compare page (spec §7.6): two driver cards side by side with a round "VS" badge between, and the
 * button that takes the viewer to the results. Picking a car on either side is the caller's to write to the link;
 * neither side offers the car the other side has.
 */
import type { Driver } from "../../api/types";
import { DriverCardSelect, splitName } from "../race/DriverCardSelect";

interface VsProps {
  roster: Driver[];
  a?: number;
  b?: number;
  onPick(side: "a" | "b", n: number): void;
}

export function VsCards({ roster, a, b, onPick }: VsProps) {
  return (
    <div className="relative grid gap-3 @2xl:grid-cols-2">
      <DriverCardSelect roster={roster} value={a} exclude={b} label="First driver" onChange={(n) => onPick("a", n)} />
      <DriverCardSelect roster={roster} value={b} exclude={a} label="Second driver" align="right"
        onChange={(n) => onPick("b", n)} />
      <span
        className="pointer-events-none absolute left-1/2 top-1/2 z-10 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-card-line bg-bubble text-[15px] font-black tracking-wider text-fg shadow-card">
        VS
      </span>
    </div>
  );
}

/** The surname as the card shows it ("Max VERSTAPPEN" → "Verstappen"), or the acronym / number without a name. */
export function surnameOf(driver: Driver | undefined, car: number): string {
  return splitName(driver?.full_name ?? null).last || driver?.name_acronym || String(car);
}

/**
 * Full-width accent button. Disabled with its reason shown beside it until two different cars are chosen; pressing it
 * takes the viewer to the results (the link already holds the cars).
 */
export function CompareButton({ label, reason, onPress }: { label: string; reason?: string; onPress(): void }) {
  const disabled = reason !== undefined;
  return (
    <div className="grid gap-1.5">
      <button type="button" disabled={disabled} onClick={onPress}
        className="min-h-12 w-full rounded-xl bg-accent-fill px-4 text-[16px] font-medium text-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
        {label}
      </button>
      {reason && <p className="text-center text-[13px] text-muted">{reason}</p>}
    </div>
  );
}
