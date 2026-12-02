import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";

import { apiGet, apiStream } from "../api/client";
import type {
  AiAnswer, AiExamples, AiQuery, Driver, Health, Lap, Persona, ProgressEvent, RaceProgress, RaceState, RaceStory,
  ReplayStatus, RunStatus, Sectors, SessionDetail, SessionList, SessionResult, Takeaways, Telemetry,
} from "../api/types";

const STATUS_POLL_MS = 5000;
const ACTIVE_RUN_POLL_MS = 2000;
const ACTIVE_RUN_STATES: ReadonlySet<RunStatus> = new Set(["STARTING", "RUNNING", "PAUSED", "STOPPING"]);

export const useSessions = () =>
  useQuery({ queryKey: ["sessions"], queryFn: () => apiGet<SessionList>("/api/sessions") });

export const useSession = (sessionKey?: number) =>
  useQuery({
    queryKey: ["session", sessionKey],
    queryFn: () => apiGet<SessionDetail>(`/api/sessions/${sessionKey}`),
    enabled: sessionKey !== undefined,
  });

/** The race at a lap or a replay-clock instant; the previous moment stays on screen while the next one loads. */
export const useRaceState = (sessionKey: number | undefined, moment: { lap?: number; at?: string }) =>
  useQuery({
    queryKey: ["state", sessionKey, moment.lap ?? null, moment.at ?? null],
    queryFn: () => apiGet<RaceState>(`/api/sessions/${sessionKey}/state`, { lap: moment.lap, at: moment.at }),
    enabled: sessionKey !== undefined,
    placeholderData: keepPreviousData,
  });

export const useDrivers = (sessionKey?: number) =>
  useQuery({
    queryKey: ["drivers", sessionKey],
    queryFn: () => apiGet<Driver[]>(`/api/sessions/${sessionKey}/drivers`),
    enabled: sessionKey !== undefined,
  });

// A finished race's analysis never changes, so these are fetched once per session.
const historical = <T,>(sessionKey: number | undefined, path: string, params?: Record<string, string | number>) => ({
  queryKey: [path, sessionKey, params ?? null],
  queryFn: () => apiGet<T>(`/api/sessions/${sessionKey}/${path}`, params),
  enabled: sessionKey !== undefined,
  staleTime: Infinity,
});

export const useRaceProgress = (sessionKey?: number) => useQuery(historical<RaceProgress>(sessionKey, "race-progress"));
export const useSectors = (sessionKey?: number) => useQuery(historical<Sectors>(sessionKey, "sectors"));
export const useStory = (sessionKey?: number) => useQuery(historical<RaceStory>(sessionKey, "story"));
export const useTakeaways = (sessionKey: number | undefined, persona: Persona) =>
  useQuery(historical<Takeaways>(sessionKey, "takeaways", { persona }));
export const useResults = (sessionKey?: number) => useQuery(historical<SessionResult[]>(sessionKey, "results"));

export const useLaps = (sessionKey?: number, driverNumber?: number) =>
  useQuery({
    queryKey: ["laps", sessionKey, driverNumber],
    queryFn: () => apiGet<Lap[]>(`/api/sessions/${sessionKey}/laps`, { driver_number: driverNumber }),
    enabled: sessionKey !== undefined && driverNumber !== undefined,
  });

/**
 * One driver's lap of telemetry. The previous answer stays on screen while the next one loads (smooth scrubbing);
 * it may be another driver's or session's, so callers check `isPlaceholderData` against what they asked for.
 */
export const useLapTelemetry = (sessionKey?: number, driverNumber?: number, lapNumber?: number) =>
  useQuery({
    queryKey: ["telemetry", sessionKey, driverNumber, lapNumber],
    queryFn: () =>
      apiGet<Telemetry>("/api/telemetry", { session_key: sessionKey, driver_number: driverNumber, lap_number: lapNumber }),
    enabled: sessionKey !== undefined && driverNumber !== undefined && lapNumber !== undefined,
    placeholderData: keepPreviousData,
  });

/** The suggested questions for a persona, with any answers saved ahead of time. */
export const useAiExamples = (sessionKey: number | undefined, persona: Persona) =>
  useQuery({
    queryKey: ["ai-examples", sessionKey, persona],
    queryFn: () => apiGet<AiExamples>("/api/ai/examples", { session_key: sessionKey, persona }),
    enabled: sessionKey !== undefined,
  });

/** Asks the assistant; `onStep` hears each pipeline step while the answer is being made. */
export const useAskAssistant = () =>
  useMutation({
    mutationFn: ({ query, onStep }: { query: AiQuery; onStep(event: ProgressEvent): void }) =>
      apiStream<AiAnswer>("/api/ai/query/stream", query, onStep),
  });

export const useHealth = () =>
  useQuery({ queryKey: ["health"], queryFn: () => apiGet<Health>("/health"), refetchInterval: STATUS_POLL_MS });

/** True while a replay is under way (or about to start or stop), when its progress changes quickly. */
export const isRunActive = (status?: ReplayStatus): boolean =>
  status?.run != null && ACTIVE_RUN_STATES.has(status.run.status);

export const useReplayStatus = () =>
  useQuery({
    queryKey: ["replay-status"],
    queryFn: () => apiGet<ReplayStatus>("/api/replay/status"),
    refetchInterval: (query) => (isRunActive(query.state.data) ? ACTIVE_RUN_POLL_MS : STATUS_POLL_MS),
  });
