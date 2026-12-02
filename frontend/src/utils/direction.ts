/** Comparison numbers in words: who was faster, who braked later. A sign alone never carries the direction. */

/** Positive delta: A lost time, so B was faster. */
export function timeDelta(deltaS: number | null, a: string, b: string): string {
  if (deltaS === null) return "—";
  const text = Math.abs(deltaS).toFixed(3);
  if (Number(text) === 0) return "Level";
  return `${deltaS > 0 ? b : a} ${text} s faster`;
}

/** Positive: A brakes later. Under a metre is the same point. */
export function onsetDelta(m: number | null, a: string, b: string): string {
  if (m === null) return "—";
  if (Math.abs(m) < 1) return "Same point";
  return `${m > 0 ? a : b} brakes ${Math.round(Math.abs(m))} m later`;
}

/** Positive: A is faster. */
export function speedDelta(kmh: number | null, a: string, b: string): string {
  if (kmh === null) return "—";
  const text = Math.abs(kmh).toFixed(1);
  if (Number(text) === 0) return "Level";
  return `${kmh > 0 ? a : b} +${text} km/h`;
}

/** Positive: A picks the throttle up later (further on), so negative means A is back on it earlier. */
export function pickupDelta(m: number | null, a: string, b: string): string {
  if (m === null) return "—";
  if (Math.abs(m) < 1) return "Same point";
  return `${m < 0 ? a : b} on throttle ${Math.round(Math.abs(m))} m earlier`;
}
