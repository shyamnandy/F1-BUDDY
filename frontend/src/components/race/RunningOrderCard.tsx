/**
 * The running order at the dashboard's moment (spec §5.3, §13 Overview): position, team colour, tyre and its age,
 * stops and the gap to the leader, ranked from summed lap times (hence the derived badge). A driver's button adds
 * them to the link's selection, which the other cards follow; "Ask about this" asks the assistant to explain it.
 */
import type { OrderEntry, RaceState } from "../../api/types";
import { formatGap, formatLapTime, teamColour } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { DeltaChip } from "../ui/DeltaChip";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { TyreIcon } from "./TyreIcon";

interface Props {
  state?: RaceState;
  loading: boolean;
  error: unknown;
  selected: number[];
  onToggleDriver(driverNumber: number): void;
  /** Places gained (positive) or lost since the end of lap 1, per car; a chip shows it when it isn't 0. */
  gained?: (driverNumber: number) => number | null;
}

const stops = (n: number): string => (n === 0 ? "—" : n === 1 ? "1 stop" : `${n} stops`);
const acronym = (row: Pick<OrderEntry, "acronym" | "driver_number">): string =>
  row.acronym ?? String(row.driver_number);
const lapOf = (state: RaceState): string =>
  `Lap ${state.lap > 0 ? state.lap : "—"} of ${state.total_laps > 0 ? state.total_laps : "—"}`;

const TH = "pb-2 text-[12px] font-medium text-muted";
const TD = "border-t border-line py-0.5";
// Hover fills the button with --seg (dark: --seg-on, as --seg barely shows on the dark card); on a selected row,
// which already wears that tint, hover lifts the button to the card colour instead, so it still visibly responds.
const DRIVER_BUTTON = "-mx-1.5 min-h-10 rounded-md px-1.5 text-[15px] font-medium hover:bg-seg "
  + "dark:hover:bg-seg-on group-data-selected:hover:bg-card "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
// The tint alone is about 1.2:1, so a selected row also gets a bar in --fg at its leading edge (well over 3:1 in
// both themes). It sits on the row, not the button, so the button's focus ring stays its own.
const SELECTED_MARK = "shadow-[inset_3px_0_0_var(--fg)]";

function Row({ row, selected, onToggle, gained }:
  { row: OrderEntry; selected: boolean; onToggle(): void; gained?: number | null }) {
  // A retired car keeps its last tyre, but nothing on its row competes with the cars still running.
  const ink = row.retired ? "text-muted" : "text-fg";
  return (
    // Dark --seg sits too close to the card to read as a highlight; --seg-on is the dark raised fill.
    <tr data-selected={selected || undefined} className="group data-selected:bg-seg dark:data-selected:bg-seg-on">
      <td className={`${TD} w-8 pr-3 text-right text-[13px] text-muted ${selected ? SELECTED_MARK : ""}`}>
        {row.position}
      </td>
      <td className={TD}>
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="h-4 w-[3px] shrink-0 rounded-full"
            style={{ backgroundColor: teamColour(row.team_colour) }} />
          <button type="button" aria-pressed={selected} aria-label={`Select ${acronym(row)}`} onClick={onToggle}
            className={`${DRIVER_BUTTON} ${ink}`}>
            {acronym(row)}
          </button>
          {row.team_name && (
            <span className="hidden truncate text-[13px] text-muted sm:inline">{row.team_name}</span>
          )}
          {!row.retired && gained !== undefined && gained !== null && gained !== 0 && (
            <span className="ml-auto shrink-0">
              <DeltaChip delta={`${gained > 0 ? "+" : "−"}${Math.abs(gained)}`} arrow={gained > 0 ? "up" : "down"}
                trend={gained > 0 ? "better" : "worse"} />
              <span className="sr-only">{` places since lap 1`}</span>
            </span>
          )}
        </div>
      </td>
      <td className={TD}>
        <span className="inline-flex items-center gap-1.5">
          <TyreIcon compound={row.compound} age={row.tyre_age_laps} />
          {row.tyre_age_laps !== null && (
            <span aria-hidden="true" className={`text-[13px] ${ink}`}>{row.tyre_age_laps}</span>
          )}
        </span>
      </td>
      <td className={`${TD} text-[13px] ${row.stops === 0 ? "text-muted" : "text-fg"}`}>{stops(row.stops)}</td>
      <td className={`${TD} text-right text-[15px] ${ink}`}>{formatGap(row)}</td>
    </tr>
  );
}

function OrderTable({ state, selected, onToggleDriver, gained }: Omit<Props, "loading" | "error"> & { state: RaceState }) {
  const fastest = state.fastest_lap;
  return (
    <>
      <table className="tabular w-full border-collapse text-left">
        <caption className="sr-only">{`Running order at lap ${state.lap}`}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${TH} pr-3 text-right`}>Pos</th>
            <th scope="col" className={TH}>Driver</th>
            <th scope="col" className={TH}>Tyre</th>
            <th scope="col" className={TH}>Stops</th>
            <th scope="col" className={`${TH} text-right`}>Gap</th>
          </tr>
        </thead>
        <tbody>
          {state.order.map((row) => (
            <Row key={row.driver_number} row={row} selected={selected.includes(row.driver_number)}
              onToggle={() => onToggleDriver(row.driver_number)} gained={gained?.(row.driver_number)} />
          ))}
        </tbody>
      </table>
      {fastest && (
        <p className="tabular mt-3 text-[13px] text-muted">
          {`Fastest lap so far: ${acronym(fastest)}, lap ${fastest.lap}, ${formatLapTime(fastest.time_s)}`}
        </p>
      )}
    </>
  );
}

export function RunningOrderCard({ state, loading, error, selected, onToggleDriver, gained }: Props) {
  const provenance = state && (
    <Badge tone="derived" title={state.provenance.order}>Derived from lap times</Badge>
  );
  let body;
  if (loading) body = <Skeleton className="h-64" label="Loading the running order" />;
  else if (error && !state) body = <ErrorState error={error} />;
  else if (!state || state.order.length === 0) body = <EmptyState title="No completed laps yet at this moment." />;
  else body = <OrderTable state={state} selected={selected} onToggleDriver={onToggleDriver} gained={gained} />;

  // Only an order at a lap is worth explaining; the assistant then answers at the same lap.
  const ask = state && state.lap > 0 && state.order.length > 0
    ? <AskAboutThis card="running_order" lap={state.lap} />
    : undefined;

  return (
    <Card title="Running order" subtitle={state && lapOf(state)} provenance={provenance} actions={ask}
      className="min-w-0 self-start">
      {body}
    </Card>
  );
}
