/**
 * Race pace (phase 8 remaining pages): each driver's best and median clean lap, rank, consistency and what was left
 * out of the stats and why. Rows follow the official order unless sorted; a driver's button joins the link's
 * selection, and the name opens their page.
 */
import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router";

import type { PaceRow } from "../../api/types";
import { usePace } from "../../hooks/queries";
import { useCut } from "../../state/view";
import { useUrlState } from "../../state/urlState";
import { formatLapTime, teamColour } from "../../utils/format";
import { reasonLabel } from "../../utils/labels";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

type Sort = "official" | "median" | "best";
const SORTS: { value: Sort; label: string }[] = [
  { value: "official", label: "Official order" },
  { value: "median", label: "Median" },
  { value: "best", label: "Best" },
];

const KEY: Record<Exclude<Sort, "official">, (r: PaceRow) => number | null> = {
  median: (r) => r.median_clean_s,
  best: (r) => r.best_clean_s,
};

/** Fastest first; a driver without a time goes last. */
function sorted(rows: PaceRow[], sort: Sort): PaceRow[] {
  if (sort === "official") return rows;
  const key = KEY[sort];
  return [...rows].sort((a, b) => (key(a) ?? Infinity) - (key(b) ?? Infinity));
}

/** The two reasons that cost the driver most laps: "Safety Car ×8 · Pit in-lap ×1". */
function leftOut(row: PaceRow): { short: string; full: string } {
  const entries = Object.entries(row.excluded).sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  const text = (list: [string, number][]) => list.map(([reason, n]) => `${reasonLabel(reason)} ×${n}`).join(" · ");
  return { short: text(entries.slice(0, 2)) || "—", full: text(entries) };
}

const TH = "pb-2 pr-3 text-[12px] font-medium text-muted";
const TD = "border-t border-line py-1 pr-3 text-[14px]";
const SORT_BUTTON = "min-h-10 rounded-full px-3 text-[13px] font-semibold focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent";

function PaceRowView({ row, ranked, selected, onToggle }:
  { row: PaceRow; ranked: number; selected: boolean; onToggle(): void }) {
  const { search } = useLocation();
  const name = row.acronym ?? String(row.driver_number);
  const params = new URLSearchParams(search);
  params.set("drivers", String(row.driver_number));
  const out = leftOut(row);
  return (
    <tr data-selected={selected || undefined} className="data-selected:bg-bubble">
      <td className={TD}>
        <div className="flex items-center gap-2">
          <button type="button" aria-pressed={selected} aria-label={`Choose ${name}`} onClick={onToggle}
            className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <span aria-hidden="true" className="h-4 w-[3px] rounded-full"
              style={{ backgroundColor: teamColour(row.team_colour) }} />
          </button>
          <Link to={{ pathname: "/driver", search: `?${params.toString().replace(/%2C/gi, ",")}` }}
            className="text-[15px] font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            {name}
          </Link>
        </div>
      </td>
      <td className={`${TD} whitespace-nowrap`}>
        {formatLapTime(row.best_clean_s)}
        {row.best_clean_lap !== null && <span className="ml-1 text-[12px] text-muted">lap {row.best_clean_lap}</span>}
      </td>
      <td className={`${TD} whitespace-nowrap`}>{formatLapTime(row.median_clean_s)}</td>
      <td className={`${TD} whitespace-nowrap`}>
        {row.rank === null ? <span title="Fewer than 3 clean laps">—</span> : `P${row.rank} of ${ranked}`}
      </td>
      <td className={`${TD} whitespace-nowrap`}>
        {row.rank === 1 ? "Quickest" : row.behind_best_median_s === null ? "—" : `+${row.behind_best_median_s.toFixed(3)} s`}
      </td>
      <td className={`${TD} whitespace-nowrap`}>{row.mad_s === null ? "—" : `±${row.mad_s.toFixed(3)} s MAD`}</td>
      <td className={`${TD} whitespace-nowrap`}>{row.clean_laps} of {row.laps}</td>
      <td className={`${TD} text-[13px] text-muted`} title={out.full || undefined}>{out.short}</td>
    </tr>
  );
}

export function PaceTable() {
  const { sessionKey, cutoff } = useCut();
  const pace = usePace(sessionKey, cutoff);  // Live mode: over the laps up to the one on screen
  const { drivers, toggleDriver } = useUrlState();
  const [sort, setSort] = useState<Sort>("official");
  const rows = useMemo(() => sorted(pace.data?.drivers ?? [], sort), [pace.data, sort]);
  const ariaSort = (s: Sort) => (sort === s ? "ascending" : undefined);

  let body;
  if (pace.isError) {
    body = <ErrorState error={pace.error} onRetry={retryFor(pace)} />;
  } else if (!pace.data) {
    body = <Skeleton className="h-64" label="Loading the race pace" />;
  } else if (rows.length === 0) {
    body = <EmptyState title="No laps to compare yet." />;
  } else {
    body = (
      <div className="grid gap-3">
        <div role="group" aria-label="Sort by" className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[13px] text-muted">Sort by</span>
          {SORTS.map((s) => (
            <button key={s.value} type="button" aria-pressed={sort === s.value} onClick={() => setSort(s.value)}
              className={`${SORT_BUTTON} ${sort === s.value ? "bg-seg-on text-fg shadow-card dark:bg-seg-on" : "bg-seg text-muted hover:text-fg"}`}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="tabular w-full border-collapse text-left">
            <caption className="sr-only">Race pace by driver</caption>
            <thead>
              <tr>
                <th scope="col" className={TH}>Driver</th>
                <th scope="col" aria-sort={ariaSort("best")} className={TH}>Best clean</th>
                <th scope="col" aria-sort={ariaSort("median")} className={TH}>Median clean</th>
                <th scope="col" className={TH}>Rank</th>
                <th scope="col" className={TH}>To quickest median</th>
                <th scope="col" className={TH}>Consistency</th>
                <th scope="col" className={TH}>Clean laps</th>
                <th scope="col" className={TH}>Left out</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <PaceRowView key={row.driver_number} row={row} ranked={pace.data.ranked}
                  selected={drivers.includes(row.driver_number)} onToggle={() => toggleDriver(row.driver_number)} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  return (
    <Card title="Race pace" subtitle="Clean laps only: pit, Safety Car and first laps are left out"
      provenance={pace.data && <Badge tone="derived" title={pace.data.provenance.pace}>Derived from lap times</Badge>}
      actions={<AskAboutThis card="pace" />} className="min-w-0">
      {body}
    </Card>
  );
}
