/**
 * Result (phase 8 slice 2A): the official classification. The podium first, then the full table on request.
 * Gaps are to the winner at the finish; a lapped or stopped car shows its own text instead.
 */
import { useState } from "react";

import type { SessionResult } from "../../api/types";
import { useResults } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { teamColour } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { LockedCard } from "../ui/LockedCard";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

const acronym = (r: SessionResult): string => r.acronym ?? String(r.driver_number);

/** "Winner", "+0.196", a lapped car's own text ("+1 LAP"), or the status ("DNF"). */
function gapText(r: SessionResult): string {
  if (r.position === 1) return "Winner";
  if (r.gap_to_leader_s !== null) return `+${r.gap_to_leader_s.toFixed(3)}`;
  return r.gap_to_leader ?? r.status;
}

function Podium({ rows }: { rows: SessionResult[] }) {
  return (
    <ol aria-label="Podium" className="grid gap-2 sm:grid-cols-3">
      {rows.map((r) => (
        <li key={r.driver_number} className="flex min-w-0 items-stretch gap-2 rounded-lg border border-line p-2">
          <span aria-hidden className="w-1 shrink-0 rounded-full" style={{ backgroundColor: teamColour(r.team_colour) }} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-muted">P{r.position}</p>
            <p className="text-[17px] font-semibold leading-tight">{acronym(r)}</p>
            <p className="truncate text-[13px] text-muted">{r.full_name}</p>
            <span className="mt-1 inline-flex rounded-full bg-seg px-2 py-0.5 text-[13px] font-medium tabular-nums">
              {gapText(r)}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

const TH = "pb-2 text-left text-[12px] font-medium text-muted";
const TD = "border-t border-line py-1.5 pr-2 text-[14px] tabular-nums";

function Classification({ rows }: { rows: SessionResult[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <caption className="sr-only">Full classification</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>Pos</th>
            <th scope="col" className={TH}>Driver</th>
            <th scope="col" className={TH}>Team</th>
            <th scope="col" className={TH}>Laps</th>
            <th scope="col" className={TH}>Status</th>
            <th scope="col" className={TH}>Gap</th>
            <th scope="col" className={TH}>Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.driver_number}>
              <td className={TD}>{r.position ?? "—"}</td>
              <th scope="row" className={`${TD} text-left font-semibold`}>
                <span aria-hidden className="mr-2 inline-block h-3 w-1 rounded-full align-middle"
                  style={{ backgroundColor: teamColour(r.team_colour) }} />
                {acronym(r)}
              </th>
              <td className={TD}>{r.team_name ?? "—"}</td>
              <td className={TD}>{r.laps ?? "—"}</td>
              <td className={TD}>{r.status}</td>
              <td className={TD}>{r.position === 1 ? "—" : r.gap_to_leader_s !== null
                ? `+${r.gap_to_leader_s.toFixed(3)}` : r.gap_to_leader ?? r.status}</td>
              <td className={TD}>{r.points ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Live mode before the flag: locked (the finish isn't known yet), and nothing is fetched. */
export function ResultCard() {
  return useCut().locked ? <LockedCard title="Result" /> : <ResultBody />;
}

function ResultBody() {
  const { sessionKey } = useDashboard();
  const results = useResults(sessionKey);
  const [open, setOpen] = useState(false);

  let body;
  if (results.isError) {
    body = <ErrorState error={results.error} onRetry={retryFor(results)} />;
  } else if (!results.data) {
    body = <Skeleton className="h-32" label="Loading the result" />;
  } else if (results.data.length === 0) {
    body = <EmptyState title="The official classification isn't published yet." />;
  } else {
    const podium = results.data.filter((r) => r.position !== null && r.position <= 3);
    body = (
      <div className="grid gap-3">
        <Podium rows={podium} />
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
          className="min-h-11 self-start rounded-full bg-seg px-4 text-[15px] font-semibold text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          Full classification
        </button>
        {open && <Classification rows={results.data} />}
      </div>
    );
  }
  return <Card title="Result" actions={<AskAboutThis card="result" />} provenance={<Badge tone="official">Official</Badge>}>{body}</Card>;
}
