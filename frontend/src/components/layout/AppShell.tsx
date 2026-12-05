/**
 * The frame every page sits in (spec §7.1): three full-height columns from xl — the sidebar, the middle column and
 * the docked assistant — with the sidebar and the assistant staying put while the middle scrolls. At lg the sidebar
 * is a 72 px rail and the assistant a drawer; below lg the sidebar is a drawer too. The middle column holds the top
 * bar with the race masthead, the waking banner and the lap slider, then the page's cards on a 12-column
 * grid sized by the column's own width (see Cell). While the assistant is open as a drawer or sheet (or the menu drawer is open), the rest of the frame is inert.
 */
import { useState, type ReactNode } from "react";

import { useRaceState, useReplayStatus, useSessions } from "../../hooks/queries";
import { useSlow } from "../../hooks/useSlow";
import { useAssistantModal } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { cutPeriods } from "../../state/cut";
import { useView, useViewAutoSwitch } from "../../state/view";
import { LapSlider } from "../race/LapSlider";
import { RaceStrip } from "../race/RaceStrip";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { WakingBanner } from "../ui/WakingBanner";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function AppShell({ children, assistant }: { children: ReactNode; assistant?: ReactNode }) {
  const sessions = useSessions();
  // The first request tells a sleeping free-tier backend apart from a slow page.
  const waking = useSlow(sessions.isPending);
  const { sessionKey, session, state, moment } = useDashboard();

  const failed = [sessions, session, state].find((query) => query.isError);
  // Without a session (the list is loading, failed or empty) only the list itself can still be loading.
  const loading = !failed && (sessionKey === undefined ? sessions.isPending : session.isPending || state.isPending);
  const totalLaps = state.data?.total_laps || session.data?.laps || 0;
  // While the assistant is open as a drawer or sheet, the page behind it can't be focused, clicked or read.
  const modal = useAssistantModal();
  // The clock ticks while the replay plays and the dashboard follows it. It stops at the race's final time: the
  // state at the last lap (asked for once, only during a run; after the flag the followed race time keeps growing).
  const run = useReplayStatus().data?.run;
  const race = state.data;
  const finalLap = useRaceState(moment.runActive && totalLaps > 0 ? sessionKey : undefined, { lap: totalLaps });
  const end = finalLap.data?.session_key === sessionKey ? finalLap.data?.race_time_s ?? undefined : undefined;
  const finished = race !== undefined && race.total_laps > 0 && race.lap >= race.total_laps;
  const playing = run?.status === "RUNNING" && !finished;
  const clock = {
    ticking: playing && moment.following,
    speed: run?.effective_speed ?? 1,
    endSeconds: end,
    // The green signal by the clock: a replay is playing and the dashboard shows it (from the race start).
    signal: playing && moment.streaming,
  };
  // At the chequered flag Live mode turns to Full race; Live mode's slider only shows the stream's lap.
  useViewAutoSwitch();
  const { cutoff, pending } = useView();
  const [menuOpen, setMenuOpen] = useState(false);
  const columns = assistant
    ? "lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[72px_minmax(0,1fr)_400px]"
    : "lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[72px_minmax(0,1fr)]";

  return (
    <div data-shell className={`min-h-screen text-fg lg:grid ${columns}`}>
      <div inert={modal} className="min-w-0">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      </div>
      <div inert={modal || menuOpen} className="@container min-w-0 px-4 pb-6 sm:px-6">
        <Header onMenu={() => setMenuOpen(true)}>
          <RaceStrip session={session.data} state={state.data} loading={loading} clock={clock} />
        </Header>
        <div className="pt-2 empty:hidden">
          <WakingBanner show={waking} />
        </div>
        {totalLaps > 0 && (
          <div className="mt-2">
            <LapSlider
              totalLaps={totalLaps}
              periods={pending ? [] : cutPeriods(session.data?.periods ?? [], cutoff)}  // Live mode: none still to come
              lap={moment.lap ?? state.data?.lap}
              following={moment.following}
              runActive={moment.runActive}
              readOnly={moment.live}
              onChange={moment.setLap}
              onFollow={moment.follow}
            />
          </div>
        )}
        {failed && (
          <div className="pt-4">
            <ErrorState error={failed.error} onRetry={retryFor(failed)} />
          </div>
        )}
        <main className="grid min-w-0 content-start gap-4 pt-4 @2xl:grid-cols-12">{children}</main>
      </div>
      {/* The panel places itself: the third column from xl, fixed (out of the grid) as a drawer or sheet below. */}
      {assistant}
    </div>
  );
}
