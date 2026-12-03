/**
 * The frame every page sits in (spec §7.1): three full-height columns from xl — the sidebar, the middle column and
 * the docked assistant — with the sidebar and the assistant staying put while the middle scrolls. At lg the sidebar
 * is a 72 px rail and the assistant a drawer; below lg the sidebar is a drawer too. The middle column holds the top
 * bar, the waking banner, the stream strip, the race strip and the lap slider, then the page's cards on a 12-column
 * grid sized by the column's own width (see Cell). While the assistant is open as a drawer or sheet (or the menu drawer is open), the rest of the frame is inert.
 */
import { useState, type ReactNode } from "react";
import { useLocation } from "react-router";

import { useRaceState, useReplayStatus, useSessions } from "../../hooks/queries";
import { useSlow } from "../../hooks/useSlow";
import { useAssistantModal } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { cutPeriods } from "../../state/cut";
import { useLiveRun, useView, useViewAutoSwitch } from "../../state/view";
import { LapSlider } from "../race/LapSlider";
import { RaceStrip } from "../race/RaceStrip";
import { StreamStrip } from "../stream/StreamStrip";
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
  const clock = {
    ticking: run?.status === "RUNNING" && moment.following && !finished,
    speed: run?.effective_speed ?? 1,
    endSeconds: end,
  };
  // Live mode during a run: the slider stops at the streamed lap (scrubbed back, the stream moves on unseen until
  // "Follow replay"); a run that stops early pins its last lap.
  useViewAutoSwitch();
  const { cutoff, pending } = useView();
  const maxLap = useLiveRun();
  const [menuOpen, setMenuOpen] = useState(false);
  // The stream strip is the dashboard's: Admin has its own pipeline card, and the assistant's page is a conversation.
  const { pathname } = useLocation();
  const stream = pathname !== "/admin" && pathname !== "/assistant";

  const columns = assistant
    ? "lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)_400px]"
    : "lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)]";

  return (
    <div data-shell className={`min-h-screen bg-bg text-fg lg:grid ${columns}`}>
      <div inert={modal} className="min-w-0">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      </div>
      <div inert={modal || menuOpen} className="@container min-w-0 px-4 pb-6 sm:px-6">
        <Header onMenu={() => setMenuOpen(true)} />
        <div className="pt-2 empty:hidden">
          <WakingBanner show={waking} />
        </div>
        {stream && <StreamStrip />}
        <div className="mt-3 rounded-xl border border-line bg-strip px-4">
          <RaceStrip session={session.data} state={state.data} loading={loading} clock={clock} />
          {totalLaps > 0 && (
            <LapSlider
              totalLaps={totalLaps}
              periods={pending ? [] : cutPeriods(session.data?.periods ?? [], cutoff)}  // Live mode: none still to come
              lap={moment.lap ?? state.data?.lap}
              following={moment.following}
              runActive={moment.runActive}
              maxLap={maxLap}
              onChange={moment.setLap}
              onFollow={moment.follow}
            />
          )}
        </div>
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
