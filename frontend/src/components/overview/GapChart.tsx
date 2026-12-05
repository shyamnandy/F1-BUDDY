/**
 * Gap chart (phase 8 slice 2A): how far each emphasised car runs behind the leader, lap by lap. Laps where a car is
 * a lap or more down are left out (a time gap would mislead); the leader's own line sits on zero.
 */
import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { ProgressPoint } from "../../api/types";
import { useRaceProgress } from "../../hooks/queries";
import { cutProgress } from "../../state/cut";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ChartTable } from "../ui/ChartTable";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { DASH, Legend, label, lapTable, useEmphasised } from "./emphasis";

const TICK = { fill: "var(--muted)", fontSize: 12 };
const AXIS_LINE = false;  // the hairline grid carries the scale (spec §7.6)

export function GapChart() {
  const { state } = useDashboard();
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
    body = <Skeleton className="h-72" label="Loading the gaps" />;
  } else if (progress.data.drivers.length === 0) {
    body = <EmptyState title="No lap data for this race yet." />;
  } else {
    const total = progress.data.total_laps;
    const data = Array.from({ length: total }, (_, i) => ({ lap: i + 1 } as Record<string, number>));
    const usable = (p: ProgressPoint) => p.behind_leader_s !== null && !(p.laps_behind && p.laps_behind > 0);
    for (const { driver } of emphasised) {
      for (const p of driver.points) {
        if (usable(p) && data[p.lap - 1]) data[p.lap - 1][`d${driver.driver_number}`] = p.behind_leader_s as number;
      }
    }
    const table = lapTable(emphasised, (p) => (usable(p) ? `+${p.behind_leader_s!.toFixed(3)}` : null));
    body = (
      <>
        <div role="img" aria-label="Gap to the leader" className="tabular h-72 w-full">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 288 }}>
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--line)" strokeWidth={1} vertical={false} />
              <XAxis dataKey="lap" type="number" domain={[1, total]} tick={TICK} axisLine={AXIS_LINE} tickLine={false} />
              <YAxis domain={[0, "auto"]} width={44} tick={TICK} axisLine={false} tickLine={false}
                label={{ value: "s behind the leader", angle: -90, position: "insideLeft", fill: "var(--muted)",
                  fontSize: 12, dx: 4 }} />
              <Tooltip
                cursor={{ stroke: "var(--muted)", strokeWidth: 1 }}
                contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12,
                  boxShadow: "var(--shadow)", fontSize: 13 }}
                labelStyle={{ color: "var(--muted)" }}
                itemStyle={{ color: "var(--fg)" }}
                labelFormatter={(v) => `Lap ${v}`}
                formatter={(value, _name, item) => [`+${Number(value).toFixed(3)} s`, String(item.name ?? "")]}
              />
              {lap !== undefined && <ReferenceLine x={lap} stroke="var(--muted)" strokeDasharray="2 3" />}
              {emphasised.map(({ driver, colour, dashed }) => (
                <Line key={driver.driver_number} dataKey={`d${driver.driver_number}`} name={label(driver)}
                  type="linear" stroke={colour} strokeWidth={2.5} strokeDasharray={dashed ? DASH : undefined}
                  strokeLinecap="round" strokeLinejoin="round" dot={false}
                  activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false}
                  connectNulls={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <Legend items={emphasised} />
        <ChartTable caption="Gap to the leader" columns={table.columns} rows={table.rows} />
      </>
    );
  }
  return (
    <Card title="Gap to the leader" actions={<AskAboutThis card="gaps" />} subtitle="Seconds behind P1; laps a car is lapped are left out"
      provenance={<Badge tone="derived">Derived from lap times</Badge>}>
      {body}
    </Card>
  );
}
