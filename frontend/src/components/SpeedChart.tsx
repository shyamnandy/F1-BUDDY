import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { Telemetry } from "../api/types";
import { useTheme } from "../state/preferences";
import { CARD_SURFACE, readableOn } from "../utils/colour";
import { formatCount, placeholderReadings } from "../utils/format";

interface Props {
  telemetry: Telemetry;
  driverLabel: string;
  colour: string;
}

// Chart ink from the theme tokens, so both themes stay legible; only the line wears the team's colour.
const TICK = { fill: "var(--muted)", fontSize: 12 };
const AXIS_LINE = false;  // the hairline grid carries the scale (spec §7.6)
const SPEED_TICKS = [0, 100, 200, 300];

/** Speed (km/h) against time into the lap (s). At most 2,000 points: the API downsamples beyond that. */
export function SpeedChart({ telemetry, driverLabel, colour }: Props) {
  // The line holds 3:1 on this theme's card: a team colour too light (or dark) for it is shifted just enough.
  const stroke = readableOn(colour, CARD_SURFACE[useTheme().theme]);
  const zero = telemetry.points.length ? Date.parse(telemetry.points[0].date) : 0;
  const data = telemetry.points.map((p) => ({ t: (Date.parse(p.date) - zero) / 1000, speed: p.speed, gear: p.n_gear }));
  const label = `Speed trace for ${driverLabel}, lap ${telemetry.lap_number}`;

  // tabular-nums is inherited, so the SVG tick labels line up too.
  return (
    <figure aria-label={label} className="tabular m-0">
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 320 }}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--line)" strokeWidth={1} vertical={false} />
            <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]}
              tickFormatter={(v: number) => `${v.toFixed(0)} s`} tick={TICK} axisLine={AXIS_LINE} tickLine={false} />
            <YAxis domain={[0, 360]} ticks={SPEED_TICKS} unit=" km/h" width={72} tick={TICK} axisLine={false}
              tickLine={false} />
            <Tooltip
              cursor={{ stroke: "var(--muted)", strokeWidth: 1 }}
              contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12,
                boxShadow: "var(--shadow)", fontSize: 13 }}
              labelStyle={{ color: "var(--muted)" }}
              itemStyle={{ color: "var(--fg)" }}
              labelFormatter={(v) => `${Number(v).toFixed(2)} s into the lap`}
              formatter={(value) => [`${value} km/h`, "Speed"]}
            />
            <Line type="monotone" dataKey="speed" stroke={stroke} strokeWidth={2} strokeLinecap="round"
              strokeLinejoin="round" dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive={false} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-[12px] text-muted">
        {formatCount(telemetry.total_points)} samples
        {telemetry.downsampled && `, shown as ${formatCount(telemetry.points.length)} (downsampled)`}
        {telemetry.placeholder_samples > 0 && ` · ${placeholderReadings(telemetry.placeholder_samples).text} shown as ${telemetry.placeholder_samples === 1 ? "a gap" : "gaps"}`}
      </figcaption>
    </figure>
  );
}
