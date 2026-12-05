/**
 * Head-to-head result (spec §7.6): who finished ahead (or is ahead at lap N), the two places, the gap, in a sentence.
 */
import { headToHead } from "../../utils/raceNumbers";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { useCompareData } from "./useCompareData";

export interface Side { car: number; name: string; colour: string }

export function HeadToHeadCard({ a, b }: { a: Side; b: Side }) {
  const { data, error, retry, waiting } = useCompareData();
  const h2h = waiting || error ? undefined : headToHead(a.car, b.car, [a.name, b.name], data);
  let body;
  if (error) body = <ErrorState error={error} onRetry={retry && (() => void retry())} />;
  else if (waiting) body = <Skeleton className="h-24" label="Loading the head-to-head" />;
  else if (!h2h) body = <EmptyState title="No result for these two yet." />;
  else {
    body = (
      <div className="grid gap-1">
        <p className="text-[22px] font-medium leading-tight">{h2h.headline}</p>
        <p className="tabular-nums text-[28px] font-black tracking-tight">
          <span style={{ color: a.colour }}>{h2h.score}</span>
        </p>
        <p className="text-[15px] text-muted">{h2h.sentence}</p>
      </div>
    );
  }
  return <Card title="Head-to-head" subtitle={`${a.name} against ${b.name}`}>{body}</Card>;
}
