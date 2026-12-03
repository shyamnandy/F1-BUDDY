/**
 * Event rates from the consumer's processed counter (spec §7.2): the change between consecutive polls divided by
 * the time between them. Kept in memory only, the last 12 polls (a minute at 5 s). A counter that goes down means a
 * new replay reset it: the history starts again, so no rate is ever negative or invented.
 */
export interface RateSample {
  atMs: number;
  processed: number;
}

export function pushSample(samples: RateSample[], processed: number | null, atMs: number, max = 12): RateSample[] {
  if (processed === null) return samples;
  const last = samples[samples.length - 1];
  if (last && processed < last.processed) return [{ atMs, processed }];
  return [...samples, { atMs, processed }].slice(-max);
}

/** Events per second between two samples; null when the time between them isn't positive. */
const between = (a: RateSample, b: RateSample): number | null =>
  b.atMs > a.atMs ? ((b.processed - a.processed) * 1000) / (b.atMs - a.atMs) : null;

/** The latest rate (the last two samples), or null with fewer than two. */
export function ratePerSecond(samples: RateSample[]): number | null {
  if (samples.length < 2) return null;
  return between(samples[samples.length - 2], samples[samples.length - 1]);
}

/** Every interval's rate, oldest first, for the sparkline. */
export function rateSeries(samples: RateSample[]): number[] {
  const rates: number[] = [];
  for (let i = 1; i < samples.length; i += 1) {
    const rate = between(samples[i - 1], samples[i]);
    if (rate !== null) rates.push(rate);
  }
  return rates;
}
