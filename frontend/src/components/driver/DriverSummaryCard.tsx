/**
 * Driver summary (phase 8 remaining pages): who the car is, how it finished, where its clean pace ranks and which
 * tyres it ran, all in a few lines. In Live mode its place at the lap on screen stands in for the result (no points),
 * and the pace is over the laps up to it.
 */
import type { OrderEntry, SessionResult } from "../../api/types";
import { usePace, useResults } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { formatLapTime, teamColour } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { TyreIcon } from "../race/TyreIcon";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { acronymOf, stintRange, type DriverProps } from "./shared";

/** "P3 · Finished", or "DNF · 31 laps". */
function resultText(r: SessionResult): string {
  if (r.position !== null) return `P${r.position} · ${r.status}`;
  return r.laps ? `${r.status} · ${r.laps} ${r.laps === 1 ? "lap" : "laps"}` : r.status;
}

/** "P5 at lap 9", or "Out · 7 laps" for a car already retired, from the running order at the lap. */
function placeText(row: OrderEntry | undefined, lap: number): string {
  if (!row) return "—";
  if (row.retired) return `Out · ${row.laps_completed} ${row.laps_completed === 1 ? "lap" : "laps"}`;
  return `P${row.position} at lap ${lap}`;
}

function Fact({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-line p-3">
      <dt className="text-[13px] font-medium text-muted">{label}</dt>
      <dd className="tabular mt-1 text-[17px] font-semibold leading-snug">{value}</dd>
      {detail && <dd className="tabular mt-0.5 text-[13px] text-muted">{detail}</dd>}
    </div>
  );
}

export function DriverSummaryCard({ car, driver }: DriverProps) {
  const { state } = useDashboard();
  const { sessionKey, cutoff, locked } = useCut();
  const pace = usePace(sessionKey, cutoff);
  const results = useResults(locked ? undefined : sessionKey);  // Live mode: the result isn't known yet
  const row = pace.data?.drivers.find((d) => d.driver_number === car);
  const result = results.data?.find((r) => r.driver_number === car);
  const acronym = acronymOf(car, driver, row);

  let body;
  if (pace.isError) {
    body = <ErrorState error={pace.error} onRetry={retryFor(pace)} />;
  } else if (!pace.data) {
    body = <Skeleton className="h-40" label="Loading the driver summary" />;
  } else {
    const rank = !row ? "—" : row.rank === null ? "Not ranked (fewer than 3 clean laps)"
      : `P${row.rank} of ${pace.data.ranked} on median clean pace`;
    body = (
      <div className="grid gap-4">
        <div className="flex items-stretch gap-3">
          <span aria-hidden="true" className="w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: teamColour(driver?.team_colour ?? row?.team_colour) }} />
          <div className="min-w-0">
            <p className="text-[22px] font-semibold leading-tight">{driver?.full_name ?? acronym}</p>
            <p className="text-[14px] text-muted">{driver?.team_name ?? "Team unknown"}</p>
          </div>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {locked ? (
            <Fact label="Position" value={cutoff === undefined ? "—"
              : placeText(state.data?.order.find((o) => o.driver_number === car), cutoff)} />
          ) : result || results.data ? (
            <Fact label="Result" value={result ? resultText(result) : "Not classified"} />
          ) : (
            <div className="min-w-0 rounded-lg border border-line p-3">
              <p className="text-[13px] font-medium text-muted">Result</p>
              {results.isError
                ? <p role="alert" className="mt-1 text-[13px]">Couldn't load the result.</p>
                : <Skeleton className="mt-1 h-6" label="Loading the result" />}
            </div>
          )}
          <Fact label="Pace rank" value={rank} />
          <Fact label="Best clean lap" value={row ? formatLapTime(row.best_clean_s) : "—"}
            detail={row?.best_clean_lap != null ? `Lap ${row.best_clean_lap}` : undefined} />
          <Fact label="Clean laps" value={row ? `${row.clean_laps} of ${row.laps}` : "—"} />
        </dl>
        {row && row.stints.length > 0 && (
          <ul aria-label="Stints" className="flex flex-wrap gap-2">
            {row.stints.map((s, i) => (
              <li key={s.stint_number ?? i}
                className="tabular inline-flex items-center gap-1.5 rounded-full bg-seg px-2.5 py-1 text-[13px]">
                <TyreIcon compound={s.compound} />
                <span>{stintRange(s)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  return (
    <Card title="Driver summary" provenance={<Badge tone="derived" title={pace.data?.provenance.pace}>Derived from lap times</Badge>}
      actions={<AskAboutThis card="driver_summary" driver={acronym} drivers={[car]} />} className="min-w-0">
      {body}
    </Card>
  );
}
