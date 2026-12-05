/**
 * Several traces stacked on one shared x axis (speed over throttle over brake, say). Each panel is its own Recharts
 * chart; `syncId` ties the cursors together, and the panel under the pointer shows every panel's values at that x in
 * one tooltip. Only the last panel draws the x axis. Every series is capped at 2,000 points, and "Show as table" lists
 * an even sample of the rows, so the numbers are readable without the picture.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useTheme } from "../../state/preferences";
import { CARD_SURFACE, readableOn } from "../../utils/colour";
import { DASH } from "../overview/emphasis";
import { ChartTable } from "../ui/ChartTable";

export interface ChartSeries { key: string; label: string; colour: string; dashed?: boolean; values: (number | null)[] }
export interface ChartPanel {
  id: string; label: string; unit: string; height: number; series: ChartSeries[];
  domain?: [number, number]; ticks?: number[]; step?: boolean; zeroLine?: boolean;
}
export interface ChartMarker { at: number; label: string }

interface Props {
  label: string;
  x: (number | null)[];
  xUnit: "m" | "s";
  panels: ChartPanel[];
  markers?: ChartMarker[];
  tableRows?: number;
}

const MAX_POINTS = 2000;
const AXIS_HEIGHT = 26;
const Y_WIDTH = 52;
const MARGIN = { top: 6, right: 12, bottom: 0, left: 0 };
const MARKER_MARGIN_TOP = 20;  // room above the first panel for the marker labels, clear of the top y tick
const MIN_LABEL_GAP_PX = 56;
const TICK = { fill: "var(--muted)", fontSize: 12 };
const AXIS_LINE = false;  // the hairline grid carries the scale (spec §7.6)

const formatX = (v: number, unit: "m" | "s"): string => (unit === "m" ? `${(v / 1000).toFixed(1)} km` : `${v.toFixed(0)} s`);
const formatValue = (v: number | null | undefined, unit: string): string =>
  v === null || v === undefined ? "—" : `${Math.round(v * 100) / 100} ${unit}`.trim();

/** At most `max` indices, spread evenly and always including the first and the last. */
export function sampleIndices(length: number, max: number): number[] {
  if (max < 2) return length > 0 && max > 0 ? [0] : [];
  if (length <= max) return Array.from({ length }, (_, i) => i);
  const picked = new Set<number>();
  for (let k = 0; k < max; k += 1) picked.add(Math.round((k * (length - 1)) / (max - 1)));
  return [...picked];
}

/**
 * The markers whose labels are written: a label stays only when it sits at least `minGapPx` after the previous kept
 * one (`span` is the x range, `plotPx` the plot's width). Every marker's line is still drawn.
 */
export function labelledMarkers(markers: ChartMarker[], span: number, plotPx: number,
  minGapPx = MIN_LABEL_GAP_PX): ChartMarker[] {
  if (!(span > 0) || !(plotPx > 0)) return markers.slice(0, 1);
  const kept: ChartMarker[] = [];
  for (const m of [...markers].sort((a, b) => a.at - b.at)) {
    const last = kept[kept.length - 1];
    if (!last || ((m.at - last.at) * plotPx) / span >= minGapPx) kept.push(m);
  }
  return kept;
}

export function StackedChart({ label, x, xUnit, panels, markers = [], tableRows = 60 }: Props) {
  const surface = CARD_SURFACE[useTheme().theme];
  const syncId = useId();  // per chart, so two charts never move each other's cursor
  const [hovered, setHovered] = useState<string | null>(null);
  const figureRef = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(800);
  useEffect(() => {
    const el = figureRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => { if (el.clientWidth > 0) setWidth(el.clientWidth); });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const indices = useMemo(() => sampleIndices(x.length, MAX_POINTS), [x.length]);
  const rows = useMemo(() => indices.map((i) => {
    const row: Record<string, number | null> = { i, x: x[i] };
    for (const panel of panels) for (const s of panel.series) row[`${panel.id}:${s.key}`] = s.values[i] ?? null;
    return row;
  }), [indices, x, panels]);
  const domain: [number, number] | undefined = useMemo(() => {
    const finite = x.filter((v): v is number => v !== null);
    return finite.length ? [Math.min(...finite), Math.max(...finite)] : undefined;
  }, [x]);

  const labelled = useMemo(() => {
    const span = domain ? domain[1] - domain[0] : 0;
    return new Set(labelledMarkers(markers, span, width - Y_WIDTH - MARGIN.right));
  }, [markers, domain, width]);

  const colourOf = (s: ChartSeries) => readableOn(s.colour, surface);

  /** One tooltip for every panel: the values at the hovered row. */
  const tooltip = (panelId: string) => ({ active, payload }: TooltipContentProps<ValueType, NameType>) => {
    const i = (payload?.[0]?.payload as { i?: number } | undefined)?.i;
    if (!active || i === undefined || panelId !== hovered) return null;
    return (
      <div className="tabular rounded-lg border border-line bg-card p-2.5 text-[13px] shadow-card">
        <p className="mb-1 text-muted">{x[i] === null ? "—" : formatX(x[i] as number, xUnit)} into the lap</p>
        {panels.map((panel) => (
          <div key={panel.id} className="mt-1">
            <p className="font-medium">{panel.label}</p>
            {panel.series.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-0.5 w-4" style={{ background: colourOf(s) }} />
                <span className="text-muted">{s.label}</span>
                <span className="ml-auto pl-3">{formatValue(s.values[i], panel.unit)}</span>
              </p>
            ))}
          </div>
        ))}
      </div>
    );
  };

  const tableIndices = sampleIndices(x.length, tableRows);
  const columns = [xUnit === "m" ? "Distance (m)" : "Time (s)",
    ...panels.flatMap((p) => p.series.map((s) => `${s.label} ${p.label.toLowerCase()} (${p.unit})`))];
  const tableData = tableIndices.map((i) => [
    x[i] === null ? "—" : String(Math.round((x[i] as number) * 10) / 10),
    ...panels.flatMap((p) => p.series.map((s) => formatValue(s.values[i], ""))),
  ]);

  return (
    <figure ref={figureRef} aria-label={label} className="tabular m-0">
      {panels.map((panel, index) => {
        const last = index === panels.length - 1;
        return (
          <div key={panel.id} onPointerEnter={() => setHovered(panel.id)} onPointerMove={() => setHovered(panel.id)}>
            <div className="flex flex-wrap items-center gap-x-3 px-1 pt-1 text-[12px] text-muted">
              <span className="font-medium text-fg">{panel.label}</span>
              <span>{panel.unit}</span>
              {panel.series.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1.5">
                  <svg aria-hidden="true" width="18" height="4" className="shrink-0">
                    <line x1="0" y1="2" x2="18" y2="2" stroke={colourOf(s)} strokeWidth="2"
                      strokeDasharray={s.dashed ? DASH : undefined} />
                  </svg>
                  {s.label}
                </span>
              ))}
            </div>
            <div className="w-full" style={{ height: panel.height + (last ? AXIS_HEIGHT : 0) + (index === 0 && markers.length ? MARKER_MARGIN_TOP - MARGIN.top : 0) }}>
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: panel.height }}>
                <LineChart data={rows} syncId={syncId}
                  margin={index === 0 && markers.length ? { ...MARGIN, top: MARKER_MARGIN_TOP } : MARGIN}>
                  <CartesianGrid stroke="var(--line)" strokeWidth={1} vertical={false} />
                  <XAxis dataKey="x" type="number" domain={domain ?? ["dataMin", "dataMax"]} hide={!last}
                    tickFormatter={(v: number) => formatX(v, xUnit)} tick={TICK} axisLine={AXIS_LINE} tickLine={false}
                    height={AXIS_HEIGHT} />
                  <YAxis domain={panel.domain ?? ["auto", "auto"]} ticks={panel.ticks} width={Y_WIDTH} tick={TICK} axisLine={false}
                    tickLine={false} />
                  <Tooltip cursor={{ stroke: "var(--muted)", strokeWidth: 1 }} content={tooltip(panel.id)} />
                  {panel.zeroLine && <ReferenceLine y={0} stroke="var(--muted)" strokeDasharray="3 3" />}
                  {index === 0 && markers.map((m) => (
                    <ReferenceLine key={`${m.at}-${m.label}`} x={m.at} stroke="var(--muted)" strokeDasharray="2 3"
                      label={labelled.has(m) ? { value: m.label, position: "top", fill: "var(--muted)", fontSize: 11 } : undefined} />
                  ))}
                  {panel.series.map((s) => (
                    <Line key={s.key} dataKey={`${panel.id}:${s.key}`} name={s.label} stroke={colourOf(s)}
                      type={panel.step ? "stepAfter" : "monotone"} strokeWidth={2} strokeLinecap="round"
                      strokeLinejoin="round" strokeDasharray={s.dashed ? DASH : undefined} dot={false}
                      activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false}
                      connectNulls={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
      <ChartTable caption={label} columns={columns} rows={tableData} />
    </figure>
  );
}
