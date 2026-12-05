/**
 * Driver page (phase 8 remaining pages; live demo redesign §7.5): one car's race. A driver card at the top picks the
 * car (the link's first driver); then its summary, lap times, laps, stints and, for the lap the dashboard is on, the
 * lap in detail. The persona doesn't change anything here.
 */
import { Link, useLocation } from "react-router";

import { DriverLapsCard } from "../components/driver/DriverLapsCard";
import { DriverStintsCard } from "../components/driver/DriverStintsCard";
import { DriverSummaryCard } from "../components/driver/DriverSummaryCard";
import { LapAnalysisCard } from "../components/driver/LapAnalysisCard";
import { LapTimesChart } from "../components/driver/LapTimesChart";
import { DriverCardSelect } from "../components/race/DriverCardSelect";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";
import { ErrorState, retryFor } from "../components/ui/ErrorState";
import { useDrivers } from "../hooks/queries";
import { useDashboard } from "../state/dashboard";
import { useUpdateSearch, useUrlState } from "../state/urlState";

export function DriverPage() {
  const { sessionKey, state, moment } = useDashboard();
  const { drivers } = useUrlState();
  const update = useUpdateSearch();
  const { search } = useLocation();
  const roster = useDrivers(sessionKey);
  const car = drivers[0];
  const driver = roster.data?.find((d) => d.driver_number === car);

  // The chosen car becomes the link's first driver; a second one (for Compare) stays.
  const choose = (n: number) => update((p) => {
    p.set("drivers", [n, ...drivers.slice(1).filter((d) => d !== n)].slice(0, 2).join(","));
  }, { replace: false });

  const picker = roster.isError && !roster.data
    ? <ErrorState error={roster.error} onRetry={retryFor(roster)} />
    : <DriverCardSelect roster={roster.data ?? []} value={driver ? car : undefined} onChange={choose} label="Driver" />;

  if (car === undefined || (roster.data && !driver)) {
    return (
      <Section index="01" eyebrow="The driver" title="Choose a driver" compact>
        <Cell span="m" fit>
          <div className="grid gap-2">
            {picker}
            <p className="text-[13px] text-muted">
              {car === undefined ? "Pick a car to see its race." : `Car ${car} isn't in this session. Pick another.`}
            </p>
          </div>
        </Cell>
      </Section>
    );
  }

  const other = drivers[1] === undefined ? undefined : roster.data?.find((d) => d.driver_number === drivers[1]);
  // The lap the dashboard is on; lap 0 means a replay that has only just started.
  const lap = state.data && state.data.lap > 0 ? state.data.lap : undefined;
  const props = { car, driver };
  // "Max VERSTAPPEN" → "Max Verstappen": OpenF1 writes the family name in capitals.
  const name = driver?.full_name
    ? driver.full_name.split(/\s+/).map((w) => (w.length > 1 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w)).join(" ")
    : `Car ${car}`;

  return (
    <>
      {drivers[1] !== undefined && (
        <p className="text-[13px] text-muted col-span-full">
          <Link to={{ pathname: "/compare", search }}
            className="font-medium text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Compare with {other?.name_acronym ?? drivers[1]}
          </Link>
          {" "}to see where the two cars gained and lost time.
        </p>
      )}
      <Section index="01" eyebrow="The driver" title={name} compact>
        <Cell span="s" narrow="s">{picker}</Cell>
        <Cell span="l" narrow="l"><DriverSummaryCard {...props} /></Cell>
      </Section>
      {/* Picking a lap moves the dashboard: Full race only (Live mode shows the stream's lap). */}
      <Section index="02" eyebrow="Lap by lap" title="Every lap of the race"
        lede="Lap times across the race; pick a lap to move the whole dashboard there.">
        <Cell wide><LapTimesChart {...props} lap={lap} onPick={moment.live ? undefined : moment.setLap} /></Cell>
        <Cell span="m"><DriverLapsCard {...props} lap={lap} onPick={moment.live ? undefined : moment.setLap} /></Cell>
        <Cell span="m" fit><DriverStintsCard {...props} /></Cell>
      </Section>
      <Section index="03" eyebrow="Lap analysis" title="Inside the lap on screen"
        lede="Where on the lap the time went, from the car's own telemetry.">
        <Cell wide><LapAnalysisCard {...props} lap={lap} stateError={state.error} /></Cell>
      </Section>
    </>
  );
}
