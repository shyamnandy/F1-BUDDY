/**
 * The header's driver dropdown (spec §5.4): adds a driver to the selection (two at most; a third replaces the
 * oldest), shown as removable chips. Opening the Driver and Comparison pages from it comes with slice 3.
 */
import type { Driver } from "../../api/types";
import { DriverChip } from "./DriverChip";

/** The header's native selects. */
export const selectClass = "min-h-10 max-w-full rounded-lg border border-line bg-card px-3 text-[13px] text-fg "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";

const acronym = (d: Driver): string => d.name_acronym ?? String(d.driver_number);

/** "3 VER · Red Bull Racing". */
const optionLabel = (d: Driver): string => {
  const name = [d.driver_number, d.name_acronym].filter((part) => part !== null).join(" ");
  return d.team_name ? `${name} · ${d.team_name}` : name;
};

interface Props {
  drivers: Driver[];
  selected: number[];
  onToggle(driverNumber: number): void;
}

export function DriverSelect({ drivers, selected, onToggle }: Props) {
  const available = drivers.filter((d) => !selected.includes(d.driver_number));
  const chosen = selected
    .map((n) => drivers.find((d) => d.driver_number === n))
    .filter((d): d is Driver => d !== undefined);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Add driver"
        className={selectClass}
        value=""
        disabled={available.length === 0}
        onChange={(e) => {
          if (e.target.value) onToggle(Number(e.target.value));
        }}
      >
        <option value="">Add driver</option>
        {available.map((d) => (
          <option key={d.driver_number} value={d.driver_number}>{optionLabel(d)}</option>
        ))}
      </select>
      {chosen.map((d) => (
        <DriverChip key={d.driver_number} acronym={acronym(d)} colour={d.team_colour}
          onRemove={() => onToggle(d.driver_number)} />
      ))}
    </div>
  );
}
