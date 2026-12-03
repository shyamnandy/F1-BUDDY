/**
 * "Rivalries in this race" (spec §7.6): pairs worth comparing, each a row with the two team colours, the pairing and
 * the reason. Pressing a row fills both driver cards. In Live mode the list comes from the running order at the lap
 * on screen (the result isn't known yet).
 */
import type { Driver, SessionResult } from "../../api/types";
import { useDrivers, useResults } from "../../hooks/queries";
import { resultsAtLap } from "../../state/cut";
import { useDashboard } from "../../state/dashboard";
import { useUpdateSearch } from "../../state/urlState";
import { useCut } from "../../state/view";
import { teamColour } from "../../utils/format";
import { rivalries } from "../../utils/rivalries";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

/** The running order's rows carry no full names; the roster has them. */
function named(rows: SessionResult[], roster: Driver[] | undefined): SessionResult[] {
  return rows.map((r) => r.full_name ? r : { ...r, full_name: roster?.find((d) => d.driver_number === r.driver_number)?.full_name ?? null });
}

export function RivalriesList() {
  const { sessionKey, state } = useDashboard();
  const { locked, cutoff } = useCut();
  const official = useResults(locked ? undefined : sessionKey);
  const roster = useDrivers(sessionKey);
  const update = useUpdateSearch();
  // Only a lap-cut order: while Live waits for the lap, the server answers the last lap (the finishing order).
  const running = state.data && cutoff !== undefined ? state.data : undefined;
  const source = locked ? { ...state, data: running && resultsAtLap(running) } : official;

  let body;
  if (source.isError) {
    body = <ErrorState error={source.error} onRetry={retryFor(source)} />;
  } else if (!source.data) {
    body = <Skeleton className="h-40" label="Loading the rivalries" />;
  } else {
    const list = rivalries(named(source.data, roster.data), running?.order);
    const colourOf = (n: number) => teamColour(source.data?.find((r) => r.driver_number === n)?.team_colour);
    body = list.length === 0
      ? <EmptyState title={locked ? "No pairs to compare yet." : "The official classification isn't published yet."} />
      : (
        <ul className="grid gap-1">
          {list.map((r) => (
            <li key={`${r.a}-${r.b}`}>
              <button type="button" aria-label={`${r.title}: ${r.reason}`}
                onClick={() => update((p) => p.set("drivers", `${r.a},${r.b}`), { replace: false })}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <span aria-hidden="true" className="flex shrink-0 gap-1">
                  <span className="size-3 rounded-full" style={{ backgroundColor: colourOf(r.a) }} />
                  <span className="size-3 rounded-full" style={{ backgroundColor: colourOf(r.b) }} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{r.title}</span>
                  <span className="block text-[13px] text-muted">{r.reason}</span>
                </span>
                <span aria-hidden="true" className="text-[18px] text-muted">›</span>
              </button>
            </li>
          ))}
        </ul>
      );
  }
  return (
    <Card title="Rivalries in this race" subtitle={cutoff ? `At lap ${cutoff}` : "From the official classification"}>
      {body}
    </Card>
  );
}
