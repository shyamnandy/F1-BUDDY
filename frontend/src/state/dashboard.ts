/**
 * The race at a moment (spec §5.3), shared by the shell and every page. During a replay run of this session the
 * dashboard follows the replay clock; otherwise the link's lap (or, without one, the server's default: the last
 * lap) is the moment every card shows.
 */
import type { UseQueryResult } from "@tanstack/react-query";

import type { RaceState, SessionDetail } from "../api/types";
import { isRunActive, useRaceState, useReplayStatus, useSession, useSessions } from "../hooks/queries";
import { useUrlState } from "./urlState";

export interface RaceMoment {
  /** A run of this session is active, the link names no lap and the replay clock is known. */
  following: boolean;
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
  const sessions = useSessions();
  const sessionKey = url.session ?? sessions.data?.items[0]?.session_key;  // the list is newest first
  const session = useSession(sessionKey);
  const replay = useReplayStatus().data;

  const runActive = isRunActive(replay) && replay?.run?.session_key === sessionKey;
  const clock = replay?.replay_clock ?? undefined;
  const following = runActive && url.lap === undefined && clock !== undefined;
  const at = following ? clock : undefined;
  const lap = following ? undefined : url.lap;
  const state = forSession(useRaceState(sessionKey, { lap, at }), sessionKey);

  const moment: RaceMoment = { following, runActive, lap, at, setLap: url.setLap, follow: () => url.setLap(undefined) };
  return { sessionKey, session, state, moment };
}
