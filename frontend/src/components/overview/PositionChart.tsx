/**
 * Position chart (phase 8 slice 2A): every car's place lap by lap, P1 at the top. The emphasised cars wear team
 * colours (2.5 px; a team's second car dashed), the rest a 1 px muted line. At most 22 cars x the race laps, well
 * under 2,000 points. A retired car's line simply stops at its last lap.
 */
import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useRaceProgress } from "../../hooks/queries";
import { cutPeriods, cutProgress } from "../../state/cut";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { chartCallouts } from "../../utils/callouts";
import { ChartCallouts } from "../charts/ChartCallouts";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ChartTable } from "../ui/ChartTable";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { DASH, Legend, isOut, label, lapTable, useEmphasised } from "./emphasis";

const TICK = { fill: "var(--muted)", fontSize: 12 };
const AXIS_LINE = false;  // the hairline grid carries the scale (spec §7.6)
const POSITION_TICKS = [1, 5, 10, 15, 20];

export function PositionChart() {
  const { state, session } = useDashboard();
  const { sessionKey, cutoff } = useCut();
  const query = useRaceProgress(sessionKey);
  // Live mode: drawn only to the lap on screen, cars in their order at that lap (spec §7.4).
  const data = useMemo(() => query.data && cutProgress(query.data, cutoff), [query.data, cutoff]);
  const progress = { ...query, data };
  const emphasised = useEmphasised(progress.data?.drivers);
  const lap = state.data?.lap;

  let body;
  if (progress.isError) {
    body = <ErrorState error={progress.error} onRetry={retryFor(progress)} />;
  } else if (!progress.data) {
    body = <Skeleton className="h-72" label="Loading the positions" />;
  } else if (progress.data.drivers.length === 0) {
    body = <EmptyState title="No lap data for this race yet." />;
  } else {
    const { drivers, total_laps: total } = progress.data;
    const shown = new Map(emphasised.map((e) => [e.driver.driver_number, e]));
    const data = Array.from({ length: total }, (_, i) => ({ lap: i + 1 } as Record<string, number>));
    for (const d of drivers) {
      for (const p of d.points) if (p.position !== null && data[p.lap - 1]) data[p.lap - 1][`d${d.driver_number}`] = p.position;
    }
    // The emphasised lines are drawn last, so they sit above the muted field.
    const ordered = [...drivers.filter((d) => !shown.has(d.driver_number)), ...emphasised.map((e) => e.driver)];
    const table = lapTable(emphasised, (p) => (p.position !== null ? `P${p.position}` : null));
    body = (
      <>
        <div role="img" aria-label="Positions lap by lap" className="tabular relative h-72 w-full">
          <ChartCallouts callouts={chartCallouts(cutPeriods(session.data?.periods ?? [], cutoff), lap, total)}
            totalLaps={total} plotLeft={32} plotRight={12} />
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 288 }}>
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--line)" strokeWidth={1} vertical={false} />
              <XAxis dataKey="lap" type="number" domain={[1, total]} tick={TICK} axisLine={AXIS_LINE} tickLine={false} />
              <YAxis reversed interval={0} domain={[1, Math.max(20, drivers.length)]} ticks={POSITION_TICKS} width={32}
                tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v: number) => `P${v}`} />
              <Tooltip
                cursor={{ stroke: "var(--muted)", strokeWidth: 1 }}
                contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12,
                  boxShadow: "var(--shadow)", fontSize: 13 }}
                labelStyle={{ color: "var(--muted)" }}
                itemStyle={{ color: "var(--fg)" }}
                labelFormatter={(v) => `Lap ${v}`}
                formatter={(value, _name, item) => [`P${value}`, String(item.name ?? "")]}
                itemSorter={(item) => Number(item.value)}
              />
              {lap !== undefined && <ReferenceLine x={lap} stroke="var(--muted)" strokeDasharray="2 3" />}
              {ordered.map((d) => {
                const e = shown.get(d.driver_number);
                return (
                  <Line key={d.driver_number} dataKey={`d${d.driver_number}`} name={label(d)} type="linear"
                    stroke={e?.colour ?? "var(--muted)"} strokeWidth={e ? 2.5 : 1} strokeOpacity={e ? 1 : 0.55}
                    strokeDasharray={e?.dashed ? DASH : undefined} strokeLinecap="round" strokeLinejoin="round"
                    dot={false} activeDot={e ? { r: 4, stroke: "var(--card)", strokeWidth: 2 } : false}
                    isAnimationActive={false} connectNulls={false} tooltipType={e ? undefined : "none"} />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <Legend items={emphasised} />
        {progress.data.provenance.positions && (
          <p className="mt-1 text-[12px] text-muted">{progress.data.provenance.positions}</p>
        )}
        {emphasised.some((e) => isOut(e.driver)) &&
          <p className="mt-1 text-[12px] text-muted">OUT: the line ends on the car's last completed lap.</p>}
        <ChartTable caption="Positions lap by lap" columns={table.columns} rows={table.rows} />
      </>
    );
  }
  return (
    <Card title="Positions" actions={<AskAboutThis card="positions" />} subtitle="Place by lap, leader at the top"
      provenance={<Badge tone="derived">Derived from lap times</Badge>}>
      {body}
    </Card>
  );
}
