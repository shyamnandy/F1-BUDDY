/**
 * Highlights (phase 8 slice 2A): three headline numbers: the fastest lap, the top speed and the biggest gain from
 * lap 1. Each comes from an endpoint the other cards already use; a tile with no data is left out.
 */
import { useDrivers, useResults, useSectors, useStory, useTakeaways } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Card } from "../ui/Card";
import { LockedCard } from "../ui/LockedCard";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { SOURCE_LABEL } from "./TakeawaysCard";

interface Tile {
  label: string;
  value: string;
  note: string;
  source: string;
}

/** Live mode before the flag: locked (the finish isn't known yet), and nothing is fetched. */
export function HighlightsCard() {
  return useCut().locked ? <LockedCard title="Highlights" /> : <HighlightsBody />;
}

function HighlightsBody() {
  const { sessionKey } = useDashboard();
  const story = useStory(sessionKey);
  const sectors = useSectors(sessionKey);
  const takeaways = useTakeaways(sessionKey, "fan");
  const results = useResults(sessionKey);
  const roster = useDrivers(sessionKey);

  const names = new Map<number, string>();
  for (const d of roster.data ?? []) if (d.name_acronym) names.set(d.driver_number, d.name_acronym);
  for (const d of sectors.data?.drivers ?? []) if (d.acronym) names.set(d.driver_number, d.acronym);
  for (const r of results.data ?? []) if (r.acronym) names.set(r.driver_number, r.acronym);
  const who = (n: number): string => names.get(n) ?? String(n);

  const tiles: Tile[] = [];
  const fastest = story.data?.moments.find((m) => m.kind === "fastest_lap");
  if (fastest) {
    tiles.push({
      label: "Fastest lap", value: fastest.detail,
      note: `${fastest.drivers[0] !== undefined ? who(fastest.drivers[0]) : "—"} · lap ${fastest.lap}`,
      source: SOURCE_LABEL[fastest.provenance],
    });
  }
  const speeds = (sectors.data?.drivers ?? []).filter((d) => d.top_speed_kmh !== null);
  if (speeds.length) {
    const top = speeds.reduce((a, b) => (b.top_speed_kmh! > a.top_speed_kmh! ? b : a));
    tiles.push({ label: "Top speed", value: `${Math.round(top.top_speed_kmh!)} km/h`, note: who(top.driver_number), source: "Official" });
  }
  const gain = takeaways.data?.items.find((t) => t.id === "biggest_gain");
  const places = gain?.text.match(/gained (\d+) places?/)?.[1];
  if (gain && places && gain.evidence.drivers[0] !== undefined) {
    tiles.push({ label: "Biggest gain", value: `+${places} places`, note: who(gain.evidence.drivers[0]),
      source: SOURCE_LABEL[gain.provenance] });
  }

  const loading = [story, sectors, takeaways].some((q) => q.isPending);
  let body;
  if (loading) body = <Skeleton className="h-24" label="Loading the highlights" />;
  else if (tiles.length === 0) body = <EmptyState title="No highlights for this race yet." />;
  else {
    body = (
      <dl className="grid gap-2 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-lg border border-line p-3">
            <dt className="text-[12px] font-medium text-muted">{t.label}</dt>
            <dd className="whitespace-nowrap text-[19px] font-semibold leading-tight tabular-nums">{t.value}</dd>
            <dd className="text-[13px] text-muted">{t.note}</dd>
            <dd className="mt-1 text-[12px] text-muted">{t.source}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return <Card title="Highlights" actions={<AskAboutThis card="highlights" />} subtitle="Each tile says where it comes from">{body}</Card>;
}
