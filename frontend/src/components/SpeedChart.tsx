import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { Telemetry } from "../api/types";
import { formatCount } from "../utils/format";

interface Props {
  telemetry: Telemetry;
  driverLabel: string;
  colour: string;
}

/** Speed (km/h) against time into the lap (s). At most 2,000 points: the API downsamples beyond that. */
export function SpeedChart({ telemetry, driverLabel, colour }: Props) {
  const zero = telemetry.points.length ? Date.parse(telemetry.points[0].date) : 0;
  const data = telemetry.points.map((p) => ({ t: (Date.parse(p.date) - zero) / 1000, speed: p.speed, gear: p.n_gear }));
  const label = `Speed trace for ${driverLabel}, lap ${telemetry.lap_number}`;

  return (
    <figure aria-label={label} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 320 }}>
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid stroke="#27272a" vertical={false} />
            <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(v: number) => `${v.toFixed(0)} s`}
              stroke="#71717a" fontSize={12} />
            <YAxis domain={[0, 360]} unit=" km/h" width={72} stroke="#71717a" fontSize={12} />
            <Tooltip
              contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
              labelFormatter={(v) => `${Number(v).toFixed(2)} s into the lap`}
              formatter={(value) => [`${value} km/h`, "Speed"]}
            />
            <Line type="monotone" dataKey="speed" stroke={colour} strokeWidth={2} dot={false} isAnimationActive={false}
              connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-zinc-400">
        {formatCount(telemetry.total_points)} samples
        {telemetry.downsampled && `, shown as ${formatCount(telemetry.points.length)} (downsampled)`}
        {telemetry.placeholder_samples > 0 && ` · ${telemetry.placeholder_samples} placeholder readings shown as gaps`}
      </figcaption>
    </figure>
  );
}
