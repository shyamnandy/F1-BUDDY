/**
 * The frame every page sits in (spec §7.3): the top bar across the full width; under it the middle column (the live
 * hero band, the waking banner, the lap slider, then the page's sections) and, from xl, the docked assistant as the
 * right-hand column, sticky under the top bar while the middle scrolls. Below xl the assistant is a drawer or sheet;
 * below lg the links move into the menu sheet. While either is open, the rest of the frame is inert.
 */
import { useState, type ReactNode } from "react";
import { useLocation } from "react-router";

import { useDrivers, useRaceState, useReplayStatus, useSessions } from "../../hooks/queries";
import { useSlow } from "../../hooks/useSlow";
import { useAssistantModal } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { cutPeriods } from "../../state/cut";
import { useView, useViewAutoSwitch } from "../../state/view";
import { LapSlider } from "../race/LapSlider";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { WakingBanner } from "../ui/WakingBanner";

import { HeroBand } from "./HeroBand";
import { MenuSheet } from "./MenuSheet";
import { pageMeta } from "./nav";
import { StatusChip } from "./StatusChip";
import { TopNav } from "./TopNav";
import { ViewSwitch } from "./ViewSwitch";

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
  const status = useReplayStatus().data;
  const run = status?.run;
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
  const { cutoff, pending, view } = useView();
  const drivers = useDrivers(sessionKey);
  const page = pageMeta(useLocation().pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const columns = assistant ? "xl:grid-cols-[minmax(0,1fr)_400px]" : "";

  return (
    <div data-shell className={`min-h-screen text-fg xl:grid xl:grid-rows-[auto_1fr] ${columns}`}>
      <div inert={modal} className="sticky top-0 z-40 xl:col-span-full">
        <TopNav onMenu={() => setMenuOpen(true)} />
        <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} />
      </div>
      <div inert={modal || menuOpen} className="@container mx-auto w-full min-w-0 max-w-[1440px] overflow-x-clip px-4 pb-10 sm:px-6">
        <h1 className="sr-only">{page.title}</h1>
        <HeroBand session={session.data} state={state.data} drivers={drivers.data} loading={loading} clock={clock}
          live={view === "live"}
          corner={<><ViewSwitch /><StatusChip status={status} state={state.data} session={session.data} /></>} />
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
        <main className="grid min-w-0 content-start gap-4 pt-6 @2xl:grid-cols-12 [&>section]:col-span-full [&>section+section]:mt-2">{children}</main>
      </div>
      {/* The panel places itself: the third column from xl, fixed (out of the grid) as a drawer or sheet below. */}
      {assistant}
    </div>
  );
}
