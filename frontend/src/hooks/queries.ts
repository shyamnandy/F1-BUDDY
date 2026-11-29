import { useQuery } from "@tanstack/react-query";

import { apiGet } from "../api/client";
import type { Driver, Health, Lap, ReplayStatus, SessionList, Telemetry } from "../api/types";

const STATUS_POLL_MS = 5000;

export const useSessions = () =>
  useQuery({ queryKey: ["sessions"], queryFn: () => apiGet<SessionList>("/api/sessions") });

export const useDrivers = (sessionKey?: number) =>
  useQuery({
    queryKey: ["drivers", sessionKey],
    queryFn: () => apiGet<Driver[]>(`/api/sessions/${sessionKey}/drivers`),
    enabled: sessionKey !== undefined,
  });

export const useLaps = (sessionKey?: number, driverNumber?: number) =>
  useQuery({
    queryKey: ["laps", sessionKey, driverNumber],
    queryFn: () => apiGet<Lap[]>(`/api/sessions/${sessionKey}/laps`, { driver_number: driverNumber }),
    enabled: sessionKey !== undefined && driverNumber !== undefined,
  });

export const useLapTelemetry = (sessionKey?: number, driverNumber?: number, lapNumber?: number) =>
  useQuery({
    queryKey: ["telemetry", sessionKey, driverNumber, lapNumber],
    queryFn: () =>
      apiGet<Telemetry>("/api/telemetry", { session_key: sessionKey, driver_number: driverNumber, lap_number: lapNumber }),
    enabled: sessionKey !== undefined && driverNumber !== undefined && lapNumber !== undefined,
  });

export const useHealth = () =>
  useQuery({ queryKey: ["health"], queryFn: () => apiGet<Health>("/health"), refetchInterval: STATUS_POLL_MS });

export const useReplayStatus = () =>
  useQuery({
    queryKey: ["replay-status"],
    queryFn: () => apiGet<ReplayStatus>("/api/replay/status"),
    refetchInterval: STATUS_POLL_MS,
  });
