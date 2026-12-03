/**
 * The race clock between polls (spec §7.3). The server's race time is the truth. While the replay plays, the clock
 * runs from the last server value at the replay speed (race seconds per real second), measured in wall time:
 * - a newer server value moves it there; one up to 2 real seconds behind what is shown is held (never a backwards
 *   step), one further behind snaps the clock back to it;
 * - it runs at most a few real seconds past the last server value, so a stalled feed never shows invented motion;
 * - nothing runs before lights-out (race time 0);
 * - it freezes at the shown time when the replay stops ticking (paused), until the next server value;
 * - it never passes the race's final time.
 */
import { useEffect, useState } from "react";

/** How far (in real seconds) the server may be behind the shown time before the clock snaps back to it. */
const DRIFT_REAL_S = 2;
/** How far (in real seconds) the clock may run past the last server value: one active poll plus slack. */
const AHEAD_REAL_S = 4;

interface Input {
  serverSeconds: number | null;
  ticking: boolean;
  speed: number;
  endSeconds?: number;
}

interface Anchor {
  server: number | null;  // the server value this anchor was made from
  base: number | null;  // where the clock runs from (the server value, or a held shown value)
  atMs: number;  // wall time of the anchor
  ticking: boolean;
  frozen: number | null;  // the shown time when ticking stopped, kept until a new server value
}

const runs = (a: Anchor) => a.ticking && a.base !== null && a.base > 0;

/** The clock at wall time `now` for this anchor (before the race's end cap). */
function shown(a: Anchor, now: number, speed: number): number | null {
  if (a.base === null || a.server === null) return a.frozen ?? a.server;
  if (!runs(a)) return a.frozen ?? a.server;
  const elapsed = Math.min(Math.max(now - a.atMs, 0) / 1000, AHEAD_REAL_S);
  return Math.min(a.base + speed * elapsed, a.server + speed * AHEAD_REAL_S);
}

export function useRaceClock({ serverSeconds, ticking, speed, endSeconds }: Input): number | null {
  const [now, setNow] = useState(() => Date.now());
  const [anchor, setAnchor] = useState<Anchor>(() => ({
    server: serverSeconds, base: serverSeconds, atMs: Date.now(), ticking, frozen: null,
  }));

  // A new server value, or the clock starting or stopping, re-anchors it during render (no stale frame).
  if (serverSeconds !== anchor.server || ticking !== anchor.ticking) {
    const at = Date.now();
    const current = shown(anchor, at, speed);
    let next: Anchor;
    if (!ticking) {
      // Stopped: keep the shown time while the server value is the one it ran from; a new value replaces it.
      const frozen = serverSeconds === anchor.server && anchor.ticking ? current : null;
      next = { server: serverSeconds, base: serverSeconds, atMs: at, ticking, frozen };
    } else {
      const ahead = current !== null && serverSeconds !== null && anchor.ticking ? current - serverSeconds : 0;
      const hold = ahead > 0 && ahead / Math.max(speed, 0.001) <= DRIFT_REAL_S;
      next = { server: serverSeconds, base: hold ? current : serverSeconds, atMs: at, ticking, frozen: null };
    }
    setAnchor(next);
    setNow(at);
  }

  const live = runs(anchor);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [live]);

  if (serverSeconds === null) return null;
  const value = shown(anchor, now, speed) ?? serverSeconds;
  return endSeconds === undefined ? value : Math.min(value, endSeconds);
}
