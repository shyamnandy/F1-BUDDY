/**
 * Live mode (spec §7.4): the `view` URL parameter, `live` (the default) or `full`. In Live mode the dashboard and the
 * assistant know only the race up to the lap on screen, the cutoff; in Full race there is no cutoff and the site
 * behaves as it always did. The cutoff is the lap the dashboard shows, so the assistant always matches the screen
 * (a link's lap wins over the stream, as it does for every card).
 */
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router";

import { useReplayStatus } from "../hooks/queries";
import type { RaceState } from "../api/types";
import { useDashboard } from "./dashboard";
import { useUpdateSearch, useUrlState } from "./urlState";

export type View = "live" | "full";

export interface ViewState {
  view: View;
  /**
   * The last lap anything may show, in Live mode before the last lap; undefined in Full race and once the last lap is
   * on screen (the whole race is known then). Before lights-out (lap 0) it is 1, the API's lowest.
   */
  cutoff?: number;
  /** Live mode, and the lap on screen isn't known yet: show nothing that could come from later in the race. */
  pending: boolean;
  setView(view: View): void;
}

/** The lap that bounds Live mode for a race at `lap` of `total`, or undefined when nothing is cut. */
export function cutoffFor(view: View, race?: { lap: number; total_laps: number }): number | undefined {
  if (view !== "live" || !race || race.total_laps <= 0 || race.lap >= race.total_laps) return undefined;
  return Math.max(race.lap, 1);
}

function useSetView() {
  const update = useUpdateSearch();
  return useCallback((view: View, replace: boolean) => update((params) => {
    if (view === "full") params.set("view", "full");
    else params.delete("view");  // live is the default
  }, { replace }), [update]);
}

/**
 * The race the dashboard shows, as far as the lap goes: the answer for the moment asked, never a bridge from another
 * one. While the next moment loads the query keeps the previous answer; that is fine between two laps of the same
 * run (the cutoff is the older lap), but the answer for "no run, last lap" would otherwise pose as the stream's lap
 * when a run starts. So a bridged answer counts only when the link names the lap, or the finish wasn't what it showed.
 */
export function settledRace(
  state: { data?: RaceState; isPlaceholderData: boolean }, lap?: number,
): { lap: number; total_laps: number } | undefined {
  const race = state.data;
  if (!race || !state.isPlaceholderData) return race;
  if (lap !== undefined) return { lap, total_laps: race.total_laps };
  return race.lap >= race.total_laps ? undefined : race;
}

export function useView(): ViewState {
  const { search } = useLocation();
  const view: View = new URLSearchParams(search).get("view") === "full" ? "full" : "live";
  const { state, moment } = useDashboard();
  const set = useSetView();
  const setView = useCallback((next: View) => set(next, false), [set]);
  const race = settledRace(state, moment.lap);
  // A run is on but its replay clock isn't known yet: the server would answer the last lap, which isn't the stream.
  const awaitingClock = moment.runActive && moment.lap === undefined && !moment.following;
  const pending = view === "live" && (race === undefined || awaitingClock);
  return { view, cutoff: pending ? undefined : cutoffFor(view, race), pending, setView };
}

const SWITCHED_KEY = "f1buddy.view-switched";

function switchedRuns(): string[] {
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(SWITCHED_KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function rememberSwitched(id: string) {
  try {
    sessionStorage.setItem(SWITCHED_KEY, JSON.stringify([...switchedRuns(), id].slice(-20)));
  } catch {
    // Storage blocked: the switch may happen again after a reload, nothing worse.
  }
}

/**
 * At the chequered flag Live mode has nothing left to hide: when a run of this session that was seen under way
 * completes, or the followed lap reaches the last one, the view turns to Full race. Once per run (remembered for the
 * tab), so switching back to Live afterwards stays Live. A run that finished before the page opened changes nothing.
 * Mount once (the shell does).
 */
export function useViewAutoSwitch() {
  const { sessionKey, state, moment } = useDashboard();
  const run = useReplayStatus().data?.run;
  const { view } = useView();
  const set = useSetView();
  const id = run && run.session_key === sessionKey ? run.replay_id : undefined;

  // The run this page has seen under way (React's adjust-state-during-render pattern).
  const [seenActive, setSeenActive] = useState<string>();
  if (id !== undefined && moment.runActive && seenActive !== id) setSeenActive(id);

  const race = state.isPlaceholderData ? undefined : state.data;  // the stream's own answer, not a bridge
  const reachedEnd = moment.following && race !== undefined && race.total_laps > 0 && race.lap >= race.total_laps;
  const completed = seenActive === id && run?.status === "COMPLETED";
  const due = id !== undefined && (reachedEnd || completed);

  useEffect(() => {
    if (!due || id === undefined || switchedRuns().includes(id)) return;
    rememberSwitched(id);
    if (view !== "full") set("full", true);  // not a history entry: Back shouldn't undo the flag
  }, [due, id, view, set]);
}

export interface Cut {
  /** The session to ask about; undefined while Live mode waits for the lap on screen (nothing is fetched yet). */
  sessionKey?: number;
  cutoff?: number;
  /** Live mode before the last lap (or still waiting for the lap): the cards that give the finish away are locked. */
  locked: boolean;
}

/** What a card needs to show the race only up to the lap on screen in Live mode. */
export function useCut(): Cut {
  const { sessionKey } = useDashboard();
  const { cutoff, pending } = useView();
  return { sessionKey: pending ? undefined : sessionKey, cutoff, locked: pending || cutoff !== undefined };
}

/**
 * Follows a replay run for Live mode and returns the slider's limit: the furthest lap seen while following the run
 * (undefined without a live run, or in Full race). A run that stops before the last lap leaves the dashboard without
 * a followed lap, which would show the whole race: the lap it had reached is pinned in the link instead.
 */
export function useLiveRun(): number | undefined {
  const { sessionKey, state, moment } = useDashboard();
  const run = useReplayStatus().data?.run;
  const { view } = useView();
  const url = useUrlState();
  const id = run && run.session_key === sessionKey ? run.replay_id : undefined;

  const [followed, setFollowed] = useState<{ id?: string; lap: number }>({ lap: 0 });
  if (followed.id !== id) setFollowed({ id, lap: 0 });
  else if (moment.following && !state.isPlaceholderData && state.data && state.data.lap > followed.lap) {
    setFollowed({ id, lap: state.data.lap });
  }

  const total = state.data?.total_laps ?? 0;
  const stoppedEarly = id !== undefined && !moment.runActive && run?.status !== "COMPLETED"
    && followed.lap > 0 && followed.lap < total;
  const pinTo = view === "live" && stoppedEarly && url.lap === undefined ? followed.lap : undefined;
  const { setLap } = url;
  useEffect(() => {
    if (pinTo !== undefined) setLap(pinTo);
  }, [pinTo, setLap]);

  return view === "live" && moment.runActive && followed.lap > 0 ? followed.lap : undefined;
}
