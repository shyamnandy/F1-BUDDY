/**
 * Race story (phase 8 slice 2A): the race as a short timeline of moments (start, Safety Cars, retirements,
 * penalties, fastest lap, finish). Each is a button that moves the dashboard to that lap and those cars; the
 * latest moment at or before the dashboard's lap is marked as the current step.
 */
import type { StoryKind, StoryMoment } from "../../api/types";
import { useStory } from "../../hooks/queries";
import { cutStory } from "../../state/cut";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { useEvidence } from "../../state/evidence";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { SOURCE_LABEL } from "./TakeawaysCard";

// Short marks rather than pictures: the title carries the meaning, so the mark is decoration.
const ICON: Record<StoryKind, string> = {
  start: "▶", safety_car: "SC", vsc: "VSC", red_flag: "■", retirement: "✕", penalty: "!", fastest_lap: "◷",
  finish: "⚑",
};

/** Index of the latest moment at or before the lap, or -1 when the dashboard is before the first. */
function currentIndex(moments: StoryMoment[], lap: number): number {
  let found = -1;
  moments.forEach((m, i) => { if (m.lap <= lap) found = i; });
  return found;
}

export function RaceStoryCard() {
  const { state, session } = useDashboard();
  const { sessionKey, cutoff } = useCut();
  const query = useStory(sessionKey);
  // Live mode: only the moments up to the lap on screen.
  const story = { ...query, data: query.data && cutStory(query.data, cutoff, session.data?.periods ?? []) };
  const follow = useEvidence();

  let body;
  if (story.isError) {
    body = <ErrorState error={story.error} onRetry={retryFor(story)} />;
  } else if (!story.data) {
    body = <Skeleton className="h-64" label="Loading the race story" />;
  } else if (story.data.moments.length === 0) {
    body = <EmptyState title="No key moments for this race yet." />;
  } else {
    const moments = story.data.moments;
    const current = state.data ? currentIndex(moments, state.data.lap) : -1;
    body = (
      <ol className="grid">
        {moments.map((m, i) => (
          <li key={`${m.lap}-${m.kind}-${i}`}>
            <button type="button" aria-current={i === current ? "step" : undefined}
              onClick={() => follow({ kind: "lap", lap: m.lap, drivers: m.drivers, anomaly_id: null })}
              className="flex min-h-11 w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-seg aria-[current=step]:ring-2 aria-[current=step]:ring-inset aria-[current=step]:ring-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <span aria-hidden className="mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-seg px-1 text-[11px] font-semibold text-muted dark:bg-seg-on">
                {ICON[m.kind]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-seg px-2 py-0.5 text-[12px] font-medium tabular-nums text-fg dark:bg-seg-on">
                    Lap {m.lap}
                  </span>
                  <span className="text-[15px] font-semibold text-fg">{m.title}</span>
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="text-[13px] text-fg">{m.detail}</span>
                  <Badge tone={m.provenance === "official" ? "official" : "derived"}>{SOURCE_LABEL[m.provenance]}</Badge>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    );
  }
  return <Card title="Race story" actions={<AskAboutThis card="race_story" />} subtitle="Select a moment to see it in the race">{body}</Card>;
}
