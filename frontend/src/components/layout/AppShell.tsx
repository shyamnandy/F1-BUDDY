/**
 * The frame every page sits in (spec §5.3, §5.4, §8): the header, the waking banner, the race strip and the lap
 * slider, then the page's cards in two columns, with the docked assistant on the right from xl (a drawer or a
 * full-screen sheet below it, which makes the rest of the frame inert while open).
 */
import type { ReactNode } from "react";

import { useSessions } from "../../hooks/queries";
import { useSlow } from "../../hooks/useSlow";
import { useAssistantModal } from "../../state/assistant";
import { useDashboard } from "../../state/dashboard";
import { LapSlider } from "../race/LapSlider";
import { RaceStrip } from "../race/RaceStrip";
import { ErrorState } from "../ui/ErrorState";
import { WakingBanner } from "../ui/WakingBanner";
import { Header } from "./Header";

const FRAME = "mx-auto max-w-[1600px] px-4 sm:px-6";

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

  return (
    <div className="min-h-screen bg-bg text-fg">
      <div inert={modal}>
        <Header sessionKey={sessionKey} />
        <div className="border-b border-line bg-strip">
          <div className={FRAME}>
            <div className="pt-3 empty:hidden">
              <WakingBanner show={waking} />
            </div>
            <RaceStrip session={session.data} state={state.data} loading={loading} />
            {totalLaps > 0 && (
              <LapSlider
                totalLaps={totalLaps}
                periods={session.data?.periods ?? []}
                lap={moment.lap ?? state.data?.lap}
                following={moment.following}
                runActive={moment.runActive}
                onChange={moment.setLap}
                onFollow={moment.follow}
              />
            )}
          </div>
        </div>
        {failed && (
          <div className={`${FRAME} pt-4`}>
            <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
          </div>
        )}
      </div>
      <main
        className={`${FRAME} grid gap-4 py-4 ${assistant ? "xl:grid-cols-[minmax(0,1fr)_380px]" : ""}`}
      >
        <div inert={modal} className="grid min-w-0 content-start gap-4 lg:grid-cols-2">{children}</div>
        {/* The panel places itself: a grid item from xl, fixed (out of the grid) as a drawer or sheet below it. */}
        {assistant}
      </main>
    </div>
  );
}
