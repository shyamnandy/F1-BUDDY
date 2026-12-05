/**
 * Lap times (phase 8 remaining pages): the car's lap time on every lap. Clean laps are filled dots in the team
 * colour joined by a line; laps left out are hollow dots with the reason in the tooltip. Safety Car, VSC and red-flag
 * laps are tinted, the analysed lap has a line, and a tyre change a small label. Laps far slower than the best
 * (pit stops, Safety Car) would flatten the rest, so they are left off the scale and counted below the chart. In Live
 * mode everything stops at the lap on screen.
 */
import { useMemo } from "react";
import type { TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useLaps, usePace, useRaceProgress, useSession } from "../../hooks/queries";
import { cutLaps, cutPeriods, cutProgress } from "../../state/cut";
import { useCut } from "../../state/view";
import { useTheme } from "../../state/preferences";
import { CARD_SURFACE, readableOn } from "../../utils/colour";
import { formatLapTime, teamColour } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ChartTable } from "../ui/ChartTable";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { acronymOf, statusText, type DriverProps } from "./shared";

interface Row {
  lap: number;
  time: number | null;
  clean: number | null;  // the time, when the lap is clean and on the scale
  left: number | null;  // the time, when the lap is left out and on the scale
  status: string;
}

const MARGIN = { top: 8, right: 12, bottom: 0, left: 0 };
const TICK = { fill: "var(--muted)", fontSize: 12 };
const AXIS_LINE = false;  // the hairline grid carries the scale (spec §7.6)
const PERIOD_NAMES: Record<string, string> = { SC: "Safety Car", VSC: "Virtual Safety Car", RED: "Red flag" };

/** m:ss.s for the axis. */
function axisTime(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, "0")}`;
}

interface DotProps { cx?: number; cy?: number; payload?: Row }

/** `onPick` undefined (Live mode: the lap is the stream's) makes the dots read-only. */
export function LapTimesChart({ car, driver, lap, onPick }: DriverProps & { lap?: number; onPick?(lap: number): void }) {
  const { sessionKey, cutoff } = useCut();
  const { theme } = useTheme();
  const lapsQuery = useLaps(sessionKey, car);
  const lapRows = useMemo(() => lapsQuery.data && cutLaps(lapsQuery.data, cutoff), [lapsQuery.data, cutoff]);
  const laps = { ...lapsQuery, data: lapRows };
  const pace = usePace(sessionKey, cutoff);
  const progressQuery = useRaceProgress(sessionKey);
  const progress = { ...progressQuery, data: progressQuery.data && cutProgress(progressQuery.data, cutoff) };
  const session = useSession(sessionKey);
  const paceRow = pace.data?.drivers.find((d) => d.driver_number === car);
  const acronym = acronymOf(car, driver, paceRow);
  const colour = readableOn(teamColour(driver?.team_colour ?? paceRow?.team_colour), CARD_SURFACE[theme], 3);

  const chart = useMemo(() => {
    if (!lapRows) return undefined;
    const times = lapRows.flatMap((l) => (l.lap_duration === null ? [] : [l.lap_duration]));
    const best = paceRow?.best_clean_s ?? (times.length ? Math.min(...times) : undefined);
    if (best === undefined) return { empty: true as const };
    const high = best * 1.15;
    const fastest = Math.min(best, ...times.filter((t) => t <= high));
    const low = fastest - 0.5;  // laps quicker than the best clean lap (left out ones) still fit
    const onScale = (t: number | null): t is number => t !== null && t >= low && t <= high;
    if (lapRows.length === 0) return { empty: true as const };
    const rows: Row[] = lapRows.map((l) => ({
      lap: l.lap_number, time: l.lap_duration,
      clean: l.clean && onScale(l.lap_duration) ? l.lap_duration : null,
      left: !l.clean && onScale(l.lap_duration) ? l.lap_duration : null,
      status: statusText(l),
    }));
    const off = lapRows.filter((l) => l.lap_duration !== null && l.lap_duration > high).length;
    return { empty: false as const, rows, low, high, off, last: Math.max(...rows.map((r) => r.lap)) };
  }, [lapRows, paceRow]);

  const stints = progress.data?.drivers.find((d) => d.driver_number === car)?.stints ?? [];
  const periods = cutPeriods(session.data?.periods ?? [], cutoff).filter((p) => p.start_lap !== null && p.period_type in PERIOD_NAMES);

  const dots = (filled: boolean) => ({ cx, cy, payload }: DotProps) => {
    if (cx === undefined || cy === undefined || !payload) return <g key={`gap-${payload?.lap}`} />;
    return (
      <g key={payload.lap} onClick={onPick && (() => onPick(payload.lap))} className={onPick ? "cursor-pointer" : undefined}>
        <circle cx={cx} cy={cy} r={12} fill="transparent" />
        {filled
          ? <circle cx={cx} cy={cy} r={3.5} fill={colour} />
          : <circle cx={cx} cy={cy} r={3.5} fill="var(--card)" stroke="var(--muted)" strokeWidth={1.5} />}
      </g>
    );
  };

  const tooltip = ({ active, payload }: TooltipContentProps<ValueType, NameType>) => {
    const row = payload?.[0]?.payload as Row | undefined;
    if (!active || !row) return null;
    return (
      <div className="tabular rounded-lg border border-line bg-card p-2.5 text-[13px] shadow-card">
        <p className="font-medium">Lap {row.lap} · {formatLapTime(row.time)}</p>
        <p className="text-muted">{row.status}</p>
      </div>
    );
  };

  let body;
  if (laps.isError) {
    body = <ErrorState error={laps.error} onRetry={retryFor(laps)} />;
  } else if (!chart) {
    body = <Skeleton className="h-72" label="Loading the lap times" />;
  } else if (chart.empty) {
    body = <EmptyState title="No timed laps for this car yet." />;
  } else {
    const label = `Lap times for ${acronym}`;
    body = (
      <figure aria-label={label} className="tabular m-0">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 288 }}>
            <LineChart data={chart.rows} margin={MARGIN}>
              <CartesianGrid stroke="var(--line)" strokeWidth={1} vertical={false} />
              <XAxis dataKey="lap" type="number" domain={[1, chart.last]} tick={TICK} axisLine={AXIS_LINE}
                tickLine={false} allowDecimals={false} />
              <YAxis domain={[chart.low, chart.high]} allowDataOverflow width={62} tick={TICK} axisLine={false}
                tickLine={false} tickFormatter={axisTime} />
              {periods.map((p, i) => (
                <ReferenceArea key={`${p.period_type}-${i}`} x1={p.start_lap as number} x2={p.end_lap ?? chart.last}
                  fill="var(--sc)" fillOpacity={0.18} stroke="none" ifOverflow="visible" />
              ))}
              {stints.slice(1).filter((s) => s.lap_start !== null).map((s) => (
                <ReferenceLine key={s.lap_start} x={s.lap_start} stroke="var(--muted)" strokeDasharray="2 3"
                  label={{ value: s.compound?.[0] ?? "?", position: "insideTopLeft", fill: "var(--muted)", fontSize: 11 }} />
              ))}
              {lap !== undefined && <ReferenceLine x={lap} stroke="var(--fg)" strokeWidth={1.5} />}
              <Tooltip cursor={{ stroke: "var(--muted)", strokeWidth: 1 }} content={tooltip} />
              <Line dataKey="clean" stroke={colour} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                dot={dots(true)} activeDot={false} isAnimationActive={false} connectNulls={false} />
              <Line dataKey="left" stroke="none" dot={dots(false)} activeDot={false} isAnimationActive={false}
                connectNulls={false} legendType="none" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <ul aria-label="Key" className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: colour }} />Clean lap
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-full border-[1.5px] border-muted" />Left out
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-4 rounded-sm bg-sc/20" />Safety Car, VSC or red flag
          </li>
        </ul>
        {chart.off > 0 && (
          <p className="mt-2 text-[13px] text-muted">
            {chart.off === 1
              ? "1 slow lap (pit stops, Safety Car) is off the scale; it's in the laps table."
              : `${chart.off} slow laps (pit stops, Safety Car) are off the scale; they're in the laps table.`}
          </p>
        )}
        <ChartTable caption={label} columns={["Lap", "Lap time", "Status"]}
          rows={chart.rows.map((r) => [`Lap ${r.lap}`, formatLapTime(r.time), r.status])} />
      </figure>
    );
  }
  return (
    <Card title="Lap times" subtitle={onPick ? "Select a lap to analyse it" : "Every lap so far"} provenance={<Badge tone="official">Official times</Badge>}
      actions={<AskAboutThis card="lap_times" driver={acronym} drivers={[car]} />} className="min-w-0">
      {body}
    </Card>
  );
}
