/**
 * The lap slider (spec §5.3): a native range input that scrubs the race lap by lap, with the Safety Car, VSC and
 * red-flag laps shaded behind the track. In Live mode it is read-only: it shows the stream's lap and nobody moves it
 * (scrubbing is for Full race). In Full race during a replay run it follows the replay clock until the user scrubs,
 * then offers to follow it again.
 *
 * Each committed lap loads the whole race on a 0.1-CPU free host, so the thumb moves on its own while dragged and the
 * lap is committed once: on release, or after a short pause (keyboard steps, or a drag that rests).
 */
import { Fragment, useEffect, useId, useRef, useState } from "react";

import type { PeriodSpan } from "../../api/types";

const PERIOD_NAMES: Record<string, string> = { SC: "Safety Car", VSC: "Virtual Safety Car", RED: "Red flag" };

interface Span {
  kind: string;
  start: number;
  end: number;
  open: boolean;  // its end hasn't been seen yet, so only the first lap is shaded
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

function spansOf(periods: PeriodSpan[], totalLaps: number): Span[] {
  return periods.flatMap((p) => {
    if (p.start_lap === null || !(p.period_type in PERIOD_NAMES)) return [];  // nothing to place it on
    const start = clamp(p.start_lap, 1, totalLaps);
    const end = p.end_lap === null ? start : clamp(p.end_lap, start, totalLaps);
    return [{ kind: p.period_type, start, end, open: p.end_lap === null }];
  });
}

/** One sentence per kind of period, e.g. "Safety Car: laps 31–35, 36–38" or "Red flag: from lap 40". */
function sentencesFor(spans: Span[]): string[] {
  const kinds = [...new Set(spans.map((s) => s.kind))];
  return kinds.map((kind) => {
    const own = spans.filter((s) => s.kind === kind);
    const closed = own.filter((s) => !s.open).map((s) => (s.start === s.end ? `${s.start}` : `${s.start}–${s.end}`));
    const parts: string[] = [];
    const oneLap = closed.length === 1 && !closed[0].includes("–");
    if (closed.length) parts.push(`${oneLap ? "lap" : "laps"} ${closed.join(", ")}`);
    for (const s of own.filter((span) => span.open)) parts.push(`from lap ${s.start}`);
    return `${PERIOD_NAMES[kind]}: ${parts.join(", ")}`;
  });
}

// A transparent native range over our own track, so the shading shows. The thumb is 16 px; the track is inset by
// its radius (inset-x-2) so a lap's shading lines up with the thumb's centre at that lap.
const RANGE = [
  "absolute inset-0 h-11 w-full cursor-pointer appearance-none rounded-lg bg-transparent disabled:cursor-default",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  "[&::-webkit-slider-runnable-track]:h-11 [&::-webkit-slider-runnable-track]:bg-transparent",
  "[&::-webkit-slider-thumb]:mt-3.5 [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none",
  "[&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2",
  "[&::-webkit-slider-thumb]:border-accent [&::-webkit-slider-thumb]:bg-fg",
  "[&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-4",
  "[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-accent",
  "[&::-moz-range-thumb]:bg-fg",
].join(" ");

const TRACK = "pointer-events-none absolute inset-x-2 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line";

const FOLLOW = "min-h-9 rounded-full border border-line px-3 text-[13px] font-semibold text-accent-ink hover:bg-seg "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

// The lap under a moving thumb, just above it, until the strip shows that lap.
const READOUT = "pointer-events-none absolute -top-2.5 whitespace-nowrap rounded-md bg-fg px-1.5 py-0.5 text-[12px] "
  + "font-semibold leading-tight text-bg shadow-card tabular";

/** How long the thumb must rest before its lap is committed (a release commits at once). */
export const SETTLE_MS = 200;

/** The lap under the thumb while it moves, and whether it has been committed yet. */
interface Draft {
  lap: number;
  sent: boolean;
}

interface Props {
  totalLaps: number;
  periods: PeriodSpan[];
  /** The lap on screen; undefined or 0 before the first lap is known. */
  lap?: number;
  following: boolean;
  runActive: boolean;
  /** Live mode: the lap is the stream's, so the thumb can't be moved. */
  readOnly?: boolean;
  onChange(lap: number): void;
  onFollow(): void;
}

export function LapSlider({ totalLaps, periods, lap, following, runActive, readOnly = false, onChange, onFollow }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const descriptionId = useId();
  const known = lap !== undefined && lap >= 1;
  // Without a lap the server answers the last one, so the thumb waits there.
  const committed = known ? clamp(lap, 1, totalLaps) : lap === 0 ? 1 : totalLaps;

  const [draft, setDraft] = useState<Draft | null>(null);
  // When the committed lap moves (our commit arriving, the replay clock, Back, a link), the thumb follows it again,
  // unless it is still being moved: then the pointer wins and its lap is committed shortly.
  const [seen, setSeen] = useState(committed);
  if (seen !== committed) {
    setSeen(committed);
    if (draft?.sent) setDraft(null);
  }
  const value = draft?.lap ?? committed;
  const moving = draft !== null && draft.lap !== committed;

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A commit after a pause runs outside render: give it the newest callback (it edits the link as last rendered).
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const commit = (n: number) => {
    clearTimeout(timer.current);
    timer.current = undefined;
    setDraft({ lap: n, sent: true });
    latestOnChange.current(n);
  };
  const scrub = (n: number) => {
    if (readOnly) return;
    setDraft({ lap: n, sent: false });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(n), SETTLE_MS);
  };
  // Release commits at once (pointer-up covers mouse, touch and pen; touchend backs it up on older touch browsers).
  const release = () => {
    if (draft && !draft.sent) commit(draft.lap);
  };

  const span = Math.max(totalLaps - 1, 1);
  const at = (laps: number) => `${(clamp(laps, 0, span) / span) * 100}%`;
  const share = (n: number) => clamp(n - 1, 0, span) / span;  // how far along the track lap n is, 0 to 1
  const spans = spansOf(periods, totalLaps);
  const sentences = sentencesFor(spans);
  const legend = [...new Set(spans.map((s) => PERIOD_NAMES[s.kind]))].join(" · ");
  const valueText = known || draft ? `Lap ${value} of ${totalLaps}` : `Lap — of ${totalLaps}`;

  const follow = () => {
    clearTimeout(timer.current);  // a pending commit would leave the clock again
    timer.current = undefined;
    setDraft(null);
    onFollow();
    input.current?.focus();  // the button goes away; keep the keyboard on the slider
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-2">
      <span aria-hidden="true" className="tabular text-[12px] text-muted">Lap 1</span>
      <div className="relative h-11 min-w-48 flex-1">
        <div aria-hidden="true" className={TRACK}>
          <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: at(value - 1) }} />
          {spans.map((s, i) => (
            // Half a lap either side, so a lap's band is centred on the thumb's position at that lap.
            <div
              key={i}
              data-period={s.kind}
              className="absolute -inset-y-0.5 rounded-sm bg-sc"
              style={{ left: at(s.start - 1.5), right: `calc(100% - ${at(s.end - 0.5)})` }}
            />
          ))}
        </div>
        <input
          ref={input}
          type="range"
          min={1}
          max={totalLaps}
          step={1}
          value={value}
          aria-label="Lap"
          aria-valuetext={valueText}
          aria-describedby={sentences.length ? descriptionId : undefined}
          disabled={readOnly}
          title={readOnly ? "Live: the lap follows the replay. Switch to Full race to move through the laps." : undefined}
          onChange={(e) => scrub(Number(e.target.value))}
          onPointerUp={release}
          onTouchEnd={release}
          className={RANGE}
        />
        {moving && (
          // Screen readers hear the same through aria-valuetext. It sits at the thumb's centre (the track's inset
          // plus its share), shifted by the same share of its own width so it never runs past the track's ends.
          <span aria-hidden="true" className={READOUT} style={{
            left: `calc(0.5rem + (100% - 1rem) * ${share(value)})`,
            transform: `translateX(-${share(value) * 100}%)`,
          }}>
            {valueText}
          </span>
        )}
      </div>
      <span aria-hidden="true" className="tabular text-[12px] text-muted">{`Lap ${totalLaps}`}</span>
      {legend && (
        // Says what the shading means, so it never rests on colour alone (screen readers get the sentences).
        <span aria-hidden="true" className="inline-flex items-center gap-1.5 text-[12px] text-muted">
          <span className="h-2 w-3 rounded-sm bg-sc" />
          {legend}
        </span>
      )}
      {sentences.length > 0 && (
        <span id={descriptionId} className="sr-only">
          {sentences.map((sentence, i) => (
            <Fragment key={sentence}>{i > 0 && ". "}<span>{sentence}</span></Fragment>
          ))}
        </span>
      )}
      <div className="flex items-center gap-2">
        <span aria-live="polite" className="text-[13px] font-medium text-fg">
          {following ? "Following the replay clock" : ""}
        </span>
        {readOnly && !following && (
          <span className="text-[12px] text-muted">Full race to move through laps</span>
        )}
        {runActive && !following && !readOnly && (
          <button type="button" onClick={follow} className={FOLLOW}>
            Follow replay
          </button>
        )}
      </div>
    </div>
  );
}
