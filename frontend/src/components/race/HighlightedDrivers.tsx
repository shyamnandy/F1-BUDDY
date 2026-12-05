/**
 * "Highlighted: BOR, ALB · Clear" above the overview's charts (spec §7.5): the drivers the link highlights (chosen in
 * the running order), with one button that clears them. Nothing is shown when none are chosen.
 */
import { useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useUpdateSearch, useUrlState } from "../../state/urlState";

const CLEAR = "min-h-8 rounded-full border border-line px-3 text-[13px] font-semibold text-accent-ink "
  + "hover:bg-bubble focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function HighlightedDrivers() {
  const { sessionKey, state } = useDashboard();
  const roster = useDrivers(sessionKey).data;
  const { drivers } = useUrlState();
  const update = useUpdateSearch();
  if (drivers.length === 0) return null;

  // The driver list's acronym, else the running order's, else the car number.
  const names = drivers.map((n) => roster?.find((d) => d.driver_number === n)?.name_acronym
    ?? state.data?.order.find((r) => r.driver_number === n)?.acronym ?? String(n));
  return (
    <div className="flex flex-wrap items-center gap-3 col-span-full">
      <p className="text-[13px] text-fg">{`Highlighted: ${names.join(", ")}`}</p>
      <button type="button" aria-label="Clear the highlighted drivers" className={CLEAR}
        onClick={() => update((p) => p.delete("drivers"), { replace: false })}>
        Clear
      </button>
    </div>
  );
}
