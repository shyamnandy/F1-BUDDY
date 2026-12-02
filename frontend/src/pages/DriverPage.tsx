/**
 * Driver page (phase 8 remaining pages): one car's race. Its summary, lap times, laps, stints and, for the lap the
 * dashboard is on, the lap in detail. The car is the header's first driver; the persona doesn't change anything here.
 */
import { Link, useLocation } from "react-router";

import { DriverLapsCard } from "../components/driver/DriverLapsCard";
import { DriverStintsCard } from "../components/driver/DriverStintsCard";
import { DriverSummaryCard } from "../components/driver/DriverSummaryCard";
import { LapAnalysisCard } from "../components/driver/LapAnalysisCard";
import { LapTimesChart } from "../components/driver/LapTimesChart";
import { DriverPicker } from "../components/race/DriverPicker";
import { Cell } from "../components/ui/Cell";
import { useDrivers } from "../hooks/queries";
import { useDashboard } from "../state/dashboard";
import { useUrlState } from "../state/urlState";

export function DriverPage() {
  const { sessionKey, state, moment } = useDashboard();
  const { drivers } = useUrlState();
  const { search } = useLocation();
  const roster = useDrivers(sessionKey);
  const car = drivers[0];
  const driver = roster.data?.find((d) => d.driver_number === car);

  if (car === undefined) {
    return (
      <Cell wide>
        <DriverPicker title="Choose a driver" reason="Pick a car here or in the header's driver menu." count={1} selected={[]} />
      </Cell>
    );
  }
  if (roster.data && !driver) {
    return (
      <Cell wide>
        <DriverPicker title="Choose a driver" reason={`Car ${car} isn't in this session. Pick another.`} count={1}
          selected={[]} />
      </Cell>
    );
  }

  const other = drivers[1] === undefined ? undefined : roster.data?.find((d) => d.driver_number === drivers[1]);
  // The lap the dashboard is on; lap 0 means a replay that has only just started.
  const lap = state.data && state.data.lap > 0 ? state.data.lap : undefined;
  const props = { car, driver };

  return (
    <>
      {drivers[1] !== undefined && (
        <p className="text-[13px] text-muted lg:col-span-2">
          <Link to={{ pathname: "/compare", search }}
            className="font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Compare with {other?.name_acronym ?? drivers[1]}
          </Link>
          {" "}to see where the two cars gained and lost time.
        </p>
      )}
      <Cell wide><DriverSummaryCard {...props} /></Cell>
      <Cell wide><LapTimesChart {...props} lap={lap} onPick={moment.setLap} /></Cell>
      <Cell><DriverLapsCard {...props} lap={lap} onPick={moment.setLap} /></Cell>
      <Cell fit><DriverStintsCard {...props} /></Cell>
      <Cell wide><LapAnalysisCard {...props} lap={lap} stateError={state.error} /></Cell>
    </>
  );
}
