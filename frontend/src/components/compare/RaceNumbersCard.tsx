/**
 * "This race in numbers" (spec §7.6): a mirrored bar per metric, each side in its team colour, the better side at
 * full strength and the other muted, the label in the middle. The values are written out at the ends, so colour is
 * never the only signal.
 */
import { raceNumbers, type MetricRow } from "../../utils/raceNumbers";
import { useCut } from "../../state/view";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import type { Side } from "./HeadToHeadCard";
import { useCompareData } from "./useCompareData";

/** Each side's bar length (0–1): the larger score of the two fills its half; lower-is-better metrics invert. */
function lengths(row: MetricRow): [number, number] {
  const { a, b } = row;
  if (a === null || b === null) return [a === null ? 0 : 1, b === null ? 0 : 1];
  if (row.lowerIsBetter) {
    const [x, y] = [1 / Math.max(a, 1e-9), 1 / Math.max(b, 1e-9)];
    const top = Math.max(x, y);
    return [x / top, y / top];
  }
  const low = Math.min(a, b, 0);
  const [x, y] = [a - low + 1, b - low + 1];
  const top = Math.max(x, y);
  return [x / top, y / top];
}

function Bar({ fraction, colour, strong, side }: { fraction: number; colour: string; strong: boolean; side: "a" | "b" }) {
  return (
    <div className={`flex h-2.5 ${side === "a" ? "justify-end" : "justify-start"}`}>
      <div className="h-full rounded-full" style={{ width: `${Math.max(fraction, 0.04) * 100}%`, backgroundColor: colour,
        opacity: strong ? 1 : 0.4 }} />
    </div>
  );
}

export function RaceNumbersCard({ a, b }: { a: Side; b: Side }) {
  const { data, error, retry, waiting } = useCompareData();
  const { cutoff } = useCut();
  const rows = waiting || error ? [] : raceNumbers(a.car, b.car, data);
  let body;
  if (error) body = <ErrorState error={error} onRetry={retry && (() => void retry())} />;
  else if (waiting) body = <Skeleton className="h-64" label="Loading the race numbers" />;
  else if (rows.length === 0) body = <EmptyState title="No numbers to compare yet." />;
  else {
    body = (
      <div className="grid gap-3">
        <div className="flex justify-between text-[13px] font-medium">
          <span style={{ color: a.colour }}>{a.name}</span><span style={{ color: b.colour }}>{b.name}</span>
        </div>
        <ul className="grid gap-3">
          {rows.map((row) => {
            const [la, lb] = lengths(row);
            const strongA = row.better !== "b";
            const strongB = row.better !== "a";
            return (
              <li key={row.label} className="grid gap-1">
                <p className="text-center text-[13px] text-muted">{row.label}</p>
                <div className="grid grid-cols-[minmax(4.5rem,auto)_1fr_1fr_minmax(4.5rem,auto)] items-center gap-2">
                  <span className={`tabular-nums text-[15px] ${row.better === "a" ? "font-medium" : ""}`}>{row.display[0]}</span>
                  <Bar fraction={la} colour={a.colour} strong={strongA} side="a" />
                  <Bar fraction={lb} colour={b.colour} strong={strongB} side="b" />
                  <span className={`tabular-nums text-right text-[15px] ${row.better === "b" ? "font-medium" : ""}`}>{row.display[1]}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <Card title="This race in numbers" subtitle={cutoff ? `Up to lap ${cutoff}` : "Over the whole race"}>{body}</Card>
  );
}
