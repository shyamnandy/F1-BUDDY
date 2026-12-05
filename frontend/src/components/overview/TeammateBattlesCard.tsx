/**
 * Teammate battles (phase 8 slice 2A): each team's two cars side by side from the official classification, the
 * better-placed one in bold, closest finish first. Selecting a row puts both cars in the dashboard's selection. In Live
 * mode the pairs come from the running order at the lap on screen (the result isn't known yet).
 */
import type { SessionResult } from "../../api/types";
import { useResults } from "../../hooks/queries";
import { resultsAtLap } from "../../state/cut";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { useUpdateSearch } from "../../state/urlState";
import { teamColour } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

const acronym = (r: SessionResult): string => r.acronym ?? String(r.driver_number);
// A car that stopped can still hold a classified place (BOT P16 on 49 laps), but it didn't finish.
const classified = (r: SessionResult): boolean => r.position !== null && r.status === "Finished";

interface Pair {
  team: string;
  colour: string | null;
  cars: [SessionResult, SessionResult];  // the better-placed first
  chip: string;
  rank: number;  // sort key: the gap in seconds, then the rest
}

function toPair(team: string, rows: SessionResult[], running: boolean): Pair | undefined {
  if (rows.length !== 2) return undefined;
  const cars = [...rows].sort((a, b) =>
    Number(!classified(a)) - Number(!classified(b)) || (a.position ?? Infinity) - (b.position ?? Infinity) || (b.laps ?? 0) - (a.laps ?? 0) || a.driver_number - b.driver_number,
  ) as [SessionResult, SessionResult];
  const [first, second] = cars;
  const base = { team, colour: first.team_colour, cars };
  if (classified(first) && classified(second)) {
    const gap = first.gap_to_leader_s !== null && second.gap_to_leader_s !== null
      ? Math.abs(second.gap_to_leader_s - first.gap_to_leader_s) : null;
    return gap !== null
      ? { ...base, chip: `${gap.toFixed(3)} s apart`, rank: gap }
      : { ...base, chip: running ? "Both running" : "Both finished", rank: 1e6 };  // a lapped car has no gap in seconds
  }
  if (classified(first)) return { ...base, chip: `${acronym(second)} retired`, rank: 2e6 };
  return { ...base, chip: "Both retired", rank: 3e6 };
}

/** `running`: the rows are a running order mid-race, so two classified cars are still running, not finished. */
export function pairTeammates(results: SessionResult[], running = false): Pair[] {
  const teams = new Map<string, SessionResult[]>();
  for (const r of results) {
    if (!r.team_name) continue;
    teams.set(r.team_name, [...(teams.get(r.team_name) ?? []), r]);
  }
  return [...teams].map(([team, rows]) => toPair(team, rows, running)).filter((p): p is Pair => p !== undefined)
    .sort((a, b) => a.rank - b.rank);
}

function Car({ r, bold }: { r: SessionResult; bold: boolean }) {
  return (
    <span className={`tabular-nums ${bold ? "font-medium text-fg" : "font-normal text-muted"}`}>
      {acronym(r)} <span className="text-[13px]">{r.position !== null ? `P${r.position}` : "OUT"}</span>
    </span>
  );
}

export function TeammateBattlesCard() {
  const { sessionKey, state } = useDashboard();
  const { locked, cutoff } = useCut();
  const official = useResults(locked ? undefined : sessionKey);
  const update = useUpdateSearch();
  // Live mode: the places at the lap on screen, from the running order (the dashboard's own state).
  const live = state.data && cutoff !== undefined ? resultsAtLap(state.data) : undefined;
  const results = locked ? { ...state, data: live } : official;

  let body;
  if (results.isError) {
    body = <ErrorState error={results.error} onRetry={retryFor(results)} />;
  } else if (!results.data) {
    body = <Skeleton className="h-40" label="Loading the teammate battles" />;
  } else {
    const pairs = pairTeammates(results.data, locked);
    body = pairs.length === 0
      ? <EmptyState title={locked ? "No teammates are both in the running order yet." : "The official classification isn't published yet."} />
      : (
        <ul className="grid gap-1">
          {pairs.map((p) => (
            <li key={p.team}>
              <button type="button" aria-label={`${p.team}: ${acronym(p.cars[0])} and ${acronym(p.cars[1])}, ${p.chip}`}
                onClick={() => update((q) => q.set("drivers", p.cars.map((c) => c.driver_number).join(",")),
                  { replace: false })}
                className="flex min-h-11 w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-1.5 text-left hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <span aria-hidden className="h-6 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: teamColour(p.colour) }} />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 text-[15px]">
                  <Car r={p.cars[0]} bold /><Car r={p.cars[1]} bold={false} />
                </span>
                <span className="rounded-full bg-seg px-2 py-0.5 text-[13px] font-medium tabular-nums">{p.chip}</span>
              </button>
            </li>
          ))}
        </ul>
      );
  }
  return (
    <Card title="Teammate battles" actions={<AskAboutThis card="teammates" />}
      subtitle={cutoff ? `At lap ${cutoff}, closest first` : "Closest finish first"}
      provenance={<Badge tone="official">Official</Badge>}>{body}</Card>
  );
}
