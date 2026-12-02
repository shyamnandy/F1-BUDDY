/**
 * Replay control (admin): start a replay, pause, resume or stop it. Commands go to the producer through the API and are
 * answered a moment later, so each one gets a row in the command log that polls until the producer replies.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { ApiError, apiGet, apiPost } from "../../api/client";
import type { CommandName, CommandQueued, ProducerCommand } from "../../api/types";
import { isRunActive, useDrivers, useReplayStatus, useSessions } from "../../hooks/queries";
import { useAdmin } from "../../state/admin";
import { useDashboard } from "../../state/dashboard";
import { sessionLabel } from "../../utils/labels";
import { Card } from "../ui/Card";
import { CONNECTION_HINT } from "../ui/ErrorState";
import { SegmentedControl } from "../ui/SegmentedControl";
import { FIELD, LABEL, PRIMARY, SECONDARY } from "./styles";

type Mode = "paced" | "backfill";
type Scope = "all" | "only";

const COMMAND_WORD: Record<CommandName, string> = { start: "Start", pause: "Pause", resume: "Resume", stop: "Stop" };
const RESUMABLE = new Set(["PAUSED", "STOPPED", "FAILED", "INTERRUPTED"]);
const MIN_SPEED = 0.1;
const MAX_SPEED = 100;
const POLL_MS = 1000;
const GIVE_UP_MS = 60_000;
const OFFLINE_MESSAGE = "The producer is offline, so it can't take commands.";

interface Entry { key: number; id: number; name: CommandName; at: number }

const timeOf = (ms: number): string => new Date(ms).toLocaleTimeString("en-GB");

function outcome(command: ProducerCommand | undefined, timedOut: boolean, error: unknown): string {
  if (error) {
    return error instanceof ApiError ? error.message : "Couldn't reach the API to check this command.";
  }
  if (!command || command.status === "pending") return timedOut ? "No answer from the producer" : "pending";
  switch (command.status) {
    case "accepted": {
      const speed = command.result?.effective_speed;
      return typeof speed === "number" ? `accepted ×${speed.toFixed(1)}` : "accepted";
    }
    case "rejected": return `rejected: ${command.error ?? "no reason was given"}`;
    case "failed": return `failed: ${command.error ?? "no reason was given"}`;
    default: return command.status;
  }
}

function LogRow({ entry }: { entry: Entry }) {
  const { call } = useAdmin();
  const queryClient = useQueryClient();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), Math.max(0, entry.at + GIVE_UP_MS - Date.now()));
    return () => clearTimeout(timer);
  }, [entry.at]);

  const query = useQuery({
    queryKey: ["producer-command", entry.id],
    queryFn: () => call((token) => apiGet<ProducerCommand>(`/api/admin/producer/commands/${entry.id}`, {}, token)),
    enabled: !timedOut,
    retry: false,
    // Stop on an answer other than pending, and on an error (a 404, a 500, a lost connection: the row says so).
    refetchInterval: (q) => (q.state.error || (q.state.data && q.state.data.status !== "pending") ? false : POLL_MS),
  });
  const command = query.data;
  const refreshed = useRef(false);
  useEffect(() => {
    if (command?.status === "accepted" && !refreshed.current) {
      refreshed.current = true;
      void queryClient.invalidateQueries({ queryKey: ["replay-status"] });
    }
  }, [command?.status, queryClient]);

  const text = outcome(command, timedOut, query.error);
  const bad = Boolean(query.error && !command) || /^(rejected|failed|No answer)/.test(text);
  return (
    <li className="flex items-baseline justify-between gap-3 border-t border-line py-1.5 text-[14px]">
      <span className={bad ? "text-red" : "text-fg"}>{COMMAND_WORD[entry.name]} · {text}</span>
      <time className="tabular shrink-0 text-[12px] text-muted">{timeOf(entry.at)}</time>
    </li>
  );
}

export function ReplayControlCard() {
  const { call } = useAdmin();
  const { sessionKey } = useDashboard();
  const sessions = useSessions();
  const replay = useReplayStatus();
  const status = replay.data;
  const queryClient = useQueryClient();

  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const [mode, setMode] = useState<Mode>("paced");
  const [speed, setSpeed] = useState("1");
  const [scope, setScope] = useState<Scope>("all");
  const [picked, setPicked] = useState<number[]>([]);
  const [log, setLog] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const counter = useRef(0);
  const sending = useRef(false);  // a second click before React re-renders must not send twice

  const session = chosen ?? sessionKey;
  const roster = useDrivers(session);
  const alive = status?.producer.alive === true;
  const runStatus = status?.run?.status;
  const active = isRunActive(status);
  const speedValue = Number(speed);
  const speedOk = mode === "backfill" || (speed.trim() !== "" && speedValue >= MIN_SPEED && speedValue <= MAX_SPEED);
  const canStart = alive && !active && session !== undefined && speedOk && !busy
    && (scope === "all" || picked.length > 0);
  const canPause = alive && runStatus === "RUNNING" && !busy;
  const canResume = alive && runStatus !== undefined && RESUMABLE.has(runStatus) && !busy;
  const canStop = alive && active && !busy;

  const send = async (name: CommandName, args: Record<string, unknown> = {}) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const queued = await call((token) =>
        apiPost<CommandQueued>("/api/admin/producer/commands", { command: name, args }, token));
      counter.current += 1;
      setLog((rows) => [{ key: counter.current, id: queued.command_id, name, at: Date.now() }, ...rows]);
      void queryClient.invalidateQueries({ queryKey: ["replay-status"] });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;  // signed out: the login form says why
      setError(e instanceof ApiError ? (e.code === "producer_offline" ? OFFLINE_MESSAGE : e.message) : CONNECTION_HINT);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const start = () => {
    if (session === undefined) return;
    const args: Record<string, unknown> = { session_key: session, mode };
    if (mode === "paced") args.speed = speedValue;
    if (scope === "only" && picked.length > 0) args.drivers = picked;
    void send("start", args);
  };

  const toggle = (n: number) => setPicked((now) => (now.includes(n) ? now.filter((x) => x !== n) : [...now, n]));

  let reason: string | null = null;
  if (status && !alive) reason = null;
  else if (active) reason = "A replay is active. Stop it before starting another.";
  else if (!speedOk) reason = "Speed must be from 0.1 to 100.";
  else if (scope === "only" && picked.length === 0) reason = "Choose at least one driver, or switch to all drivers.";

  return (
    <Card title="Replay control" className="min-w-0">
      <p className="mb-3 flex items-center gap-2 text-[14px]">
        <span aria-hidden="true" className={`size-2 rounded-full ${alive ? "bg-green" : "bg-red"}`} />
        {!status
          ? (replay.isError
            ? (replay.error instanceof ApiError ? replay.error.message : CONNECTION_HINT)
            : "Checking the producer…")
          : alive ? "Producer online"
            : "Producer offline: replay controls are disabled until it's back."}
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor="replay-session" className={LABEL}>Session</label>
          <select id="replay-session" value={session ?? ""} className={`${FIELD} w-full`}
            onChange={(e) => { setChosen(Number(e.target.value)); setPicked([]); }}>
            {session === undefined && <option value="">No sessions</option>}
            {(sessions.data?.items ?? []).map((s) => (
              <option key={s.session_key} value={s.session_key}>{sessionLabel(s)}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <span className={LABEL}>Mode</span>
            <SegmentedControl<Mode> label="Mode" value={mode} onChange={setMode}
              options={[{ value: "paced", label: "Paced" }, { value: "backfill", label: "Backfill" }]} />
          </div>
          {mode === "paced" && (
            <div>
              <label htmlFor="replay-speed" className={LABEL}>Speed</label>
              <input id="replay-speed" type="number" inputMode="decimal" min={MIN_SPEED} max={MAX_SPEED} step={0.1} value={speed}
                onChange={(e) => setSpeed(e.target.value)} className={`${FIELD} tabular w-24`} />
            </div>
          )}
        </div>
        <div className="md:col-span-2">
          <span className={LABEL}>Drivers</span>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<Scope> label="Drivers" value={scope} onChange={setScope}
              options={[{ value: "all", label: "All drivers" }, { value: "only", label: "Only:" }]} />
            {scope === "only" && (roster.data ?? []).map((d) => {
              const on = picked.includes(d.driver_number);
              return (
                <button key={d.driver_number} type="button" aria-pressed={on} onClick={() => toggle(d.driver_number)}
                  className={`tabular min-h-10 rounded-full border px-3 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${on ? "border-accent bg-card text-accent-ink" : "border-field-line text-fg hover:bg-seg"}`}>
                  {d.name_acronym ?? d.driver_number}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={!canStart} onClick={start} className={PRIMARY}>Start replay</button>
        <button type="button" disabled={!canPause} onClick={() => void send("pause")} className={SECONDARY}>Pause</button>
        <button type="button" disabled={!canResume} onClick={() => void send("resume")} className={SECONDARY}>Resume</button>
        <button type="button" disabled={!canStop} onClick={() => void send("stop")} className={SECONDARY}>Stop</button>
      </div>
      {reason && <p className="mt-2 text-[13px] text-muted">{reason}</p>}
      {error && <p role="alert" className="mt-2 text-[14px] text-red">{error}</p>}

      <div className="mt-4">
        <h3 className="mb-1 text-[13px] font-semibold text-fg">Command log</h3>
        {log.length === 0
          ? <p className="text-[13px] text-muted">Commands you send appear here with the producer's answer.</p>
          : <ul aria-label="Command log">{log.map((entry) => <LogRow key={entry.key} entry={entry} />)}</ul>}
      </div>
    </Card>
  );
}
