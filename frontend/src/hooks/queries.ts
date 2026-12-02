import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";

import { apiGet, apiStream } from "../api/client";
import type {
  AiAnswer, AiExamples, AiQuery, Anomaly, AnomalyList, ClassifiedLap, Comparison, ComparisonMode, Driver, Health,
  LapAnalysis, Pace, Persona, ProgressEvent, RaceProgress, RaceState, RaceStory, ReplayStatus, RunStatus, Sectors,
  SessionDetail, SessionList, SessionResult, Takeaways, Telemetry,
} from "../api/types";

const STATUS_POLL_MS = 5000;
const ACTIVE_RUN_POLL_MS = 2000;
const ANOMALY_POLL_MS = 3000;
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
    queryFn: () => apiGet<ClassifiedLap[]>(`/api/sessions/${sessionKey}/laps`, { driver_number: driverNumber }),
    enabled: sessionKey !== undefined && driverNumber !== undefined,
  });

/** Every classified lap of the session, all drivers (for counts across the field). */
export const useAllLaps = (sessionKey?: number) =>
  useQuery({
    queryKey: ["laps", sessionKey, "all"],
    queryFn: () => apiGet<ClassifiedLap[]>(`/api/sessions/${sessionKey}/laps`),
    enabled: sessionKey !== undefined,
    staleTime: Infinity,
  });

export const usePace = (sessionKey?: number) => useQuery(historical<Pace>(sessionKey, "pace"));

/** One lap in detail; the previous lap stays on screen while the next loads. */
export const useLapAnalysis = (sessionKey?: number, driver?: number, lap?: number) =>
  useQuery({
    queryKey: ["lap-analysis", sessionKey, driver, lap],
    queryFn: () => apiGet<LapAnalysis>("/api/analytics/lap-analysis",
      { session_key: sessionKey, driver_number: driver, lap_number: lap }),
    enabled: sessionKey !== undefined && driver !== undefined && lap !== undefined,
    placeholderData: keepPreviousData,
  });

/** Two drivers compared; `laps` ("12,14") is needed for same_lap and median_clean. */
export const useComparison = (
  sessionKey: number | undefined, a: number | undefined, b: number | undefined, mode: ComparisonMode, laps?: string,
) =>
  useQuery({
    queryKey: ["comparison", sessionKey, a, b, mode, laps ?? null],
    queryFn: () => apiGet<Comparison>("/api/analytics/driver-comparison",
      { session_key: sessionKey, driver_a: a, driver_b: b, mode, laps }),
    enabled: sessionKey !== undefined && a !== undefined && b !== undefined
      && (mode === "fastest_clean" || Boolean(laps)),
    placeholderData: keepPreviousData,
  });

export interface AnomalyFilters {
  driver?: number;
  lap?: number;
  types: string[];
  severities: string[];
  order: "time" | "severity";
  limit: number;
  offset: number;
}

/** The overview's one anomalies request; the engineer cards share it, so it is fetched once. */
export const TOP_ANOMALIES: AnomalyFilters = { types: [], severities: [], order: "severity", limit: 5, offset: 0 };

/** The anomalies of a session; the list polls while a detection run is in progress. */
export const useAnomalies = (sessionKey: number | undefined, filters: AnomalyFilters) =>
  useQuery({
    queryKey: ["anomalies", sessionKey, filters],
    queryFn: () => apiGet<AnomalyList>("/api/anomalies", {
      session_key: sessionKey, driver_number: filters.driver, lap_number: filters.lap,
      anomaly_type: filters.types.length ? filters.types : undefined,
      severity: filters.severities.length ? filters.severities : undefined,
      order: filters.order, limit: filters.limit, offset: filters.offset,
    }),
    enabled: sessionKey !== undefined,
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.latest_run?.status === "RUNNING" ? ANOMALY_POLL_MS : false),
  });

export const useAnomaly = (id?: string) =>
  useQuery({
    queryKey: ["anomaly", id],
    queryFn: () => apiGet<Anomaly>(`/api/anomalies/${id}`),
    enabled: id !== undefined,
  });

/**
 * One driver's lap of telemetry. The previous answer stays on screen while the next one loads (smooth scrubbing);
 * it may be another driver's or session's, so callers check `isPlaceholderData` against what they asked for.
 */
export const useLapTelemetry = (sessionKey?: number, driverNumber?: number, lapNumber?: number, until?: string) =>
  useQuery({
    queryKey: ["telemetry", sessionKey, driverNumber, lapNumber, until ?? null],
    queryFn: () => apiGet<Telemetry>("/api/telemetry",
      { session_key: sessionKey, driver_number: driverNumber, lap_number: lapNumber, until }),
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
