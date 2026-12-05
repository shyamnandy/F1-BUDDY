/**
 * The race at a moment (spec §5.3), shared by the shell and every page.
 *
 * Live mode (the default view) shows the stream and nothing else: no lap of anyone's choosing. During a replay run of
 * this session the dashboard follows the replay clock, from the race start (before the first data arrives) to the
 * flag, whatever lap the link names; after a run that stopped before the flag it stays where the stream stopped;
 * otherwise (no run, or a completed one) it shows the link's lap or the whole race. In Full race the link's lap is the moment (without one, the server's default: the
 * last lap), and a run of this session is followed while the link names no lap.
 */
import type { UseQueryResult } from "@tanstack/react-query";
import { useLocation } from "react-router";

import type { RaceState, SessionDetail } from "../api/types";
import { isRunActive, useRaceState, useReplayStatus, useSession, useSessions } from "../hooks/queries";
import { useUrlState } from "./urlState";

export interface RaceMoment {
  /** A run of this session is active, the replay clock is known, and the dashboard shows it (always in Live mode). */
  following: boolean;
  /** Live mode: the lap is the stream's, so nobody picks one (the slider and lap pickers are Full race only). */
  live: boolean;
  /**
   * The dashboard shows a run of this session as it streams, including the race start before its first data:
   * following, or waiting for the replay clock in Live mode.
   */
  streaming: boolean;
  /** A replay run of this session is under way (or about to start or stop). */
  runActive: boolean;
  /** The link's lap; undefined while following, or when the server should answer the last lap. */
  lap?: number;
  /** The replay clock, while following. */
  at?: string;
  setLap(n: number): void;
  /** Drops the link's lap, so a running replay is followed again. */
  follow(): void;
}

export interface Dashboard {
  sessionKey?: number;
  session: UseQueryResult<SessionDetail>;
  state: UseQueryResult<RaceState>;
  moment: RaceMoment;
}

/**
 * keepPreviousData bridges lap changes (smooth scrubbing) but would also bridge a session change, showing the old
 * race under the new one's name; until the chosen session's state arrives, report it as loading instead.
 */
function forSession(query: UseQueryResult<RaceState>, sessionKey?: number): UseQueryResult<RaceState> {
  if (query.data === undefined || query.data.session_key === sessionKey) return query;
  return {
    ...query, data: undefined, status: "pending", isPending: true, isLoading: true, isSuccess: false,
    isPlaceholderData: false,
  } as UseQueryResult<RaceState>;
}

export function useDashboard(): Dashboard {
  const url = useUrlState();
  const { search } = useLocation();
  const live = new URLSearchParams(search).get("view") !== "full";
  const sessions = useSessions();
  const sessionKey = url.session ?? sessions.data?.items[0]?.session_key;  // the list is newest first
  const session = useSession(sessionKey);
  const replay = useReplayStatus().data;

  const run = replay?.run && replay.run.session_key === sessionKey ? replay.run : null;
  const runActive = run !== null && isRunActive(replay);
  const clock = run !== null ? replay?.replay_clock ?? undefined : undefined;
  // Live mode shows the stream: a run under way, or the point where one that stopped before the flag left it.
  const stream = live && run !== null && (runActive || run.status !== "COMPLETED");
  // Before its first data a run is at the race start (lap 0, 00:00), never the last lap the server would answer.
  const raceStart = session.data?.session_key === sessionKey ? session.data?.date_start ?? undefined : undefined;

  let following: boolean;
  let lap: number | undefined;
  let at: string | undefined;
  if (stream) {
    following = runActive && clock !== undefined;
    at = clock ?? raceStart;
  } else if (live) {
    following = false;
    lap = url.lap;  // no stream to show: a link's lap (read-only here), else the whole race
  } else {
    following = runActive && url.lap === undefined && clock !== undefined;
    at = following ? clock : undefined;
    lap = following ? undefined : url.lap;
  }
  const streaming = following || (stream && runActive);
  // A stream with no moment yet (the session's start time isn't known) asks for nothing rather than the last lap.
  const asked = stream && at === undefined ? undefined : sessionKey;
  const state = forSession(useRaceState(asked, { lap, at }), sessionKey);

  const moment: RaceMoment = {
    following, live, streaming, runActive, lap, at, setLap: url.setLap, follow: () => url.setLap(undefined),
  };
  return { sessionKey, session, state, moment };
}
