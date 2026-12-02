/** Speed, throttle and brake (phase 8 remaining pages): both cars' traces over the lap's distance. */
import { AskAboutThis } from "../assistant/AskAboutThis";
import { StackedChart, type ChartPanel } from "../charts/StackedChart";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { CompareBody, lapsOf, type CompareProps } from "./shared";

export function TracesCard(props: CompareProps) {
  const { a, b, query } = props;
  return (
    <Card title="Speed, throttle and brake" subtitle={`${a.acronym} (solid) against ${b.acronym} (dashed)`}
      provenance={<Badge tone="approximate">Distance from integrated speed, ±~22 m</Badge>}
      actions={<AskAboutThis card="comparison_traces" driver={a.acronym} other={b.acronym} drivers={[a.car, b.car]}
        laps={lapsOf(query.data)} />}
      className="min-w-0">
      <CompareBody props={props} height="h-96">
        {(data) => {
          const t = data.trace;
          const pair = (id: string, label: string, unit: string, height: number, va: (number | null)[],
            vb: (number | null)[], extra: Partial<ChartPanel> = {}): ChartPanel => ({
            id, label, unit, height, ...extra,
            series: [
              { key: "a", label: a.acronym, colour: a.colour, values: va },
              { key: "b", label: b.acronym, colour: b.colour, dashed: true, values: vb },
            ],
          });
          return (
            <StackedChart label={`Speed, throttle and brake: ${a.acronym} against ${b.acronym} over distance`}
              x={t.distance_m} xUnit="m"
              panels={[
                pair("speed", "Speed", "km/h", 200, t.speed_a, t.speed_b),
                pair("throttle", "Throttle", "%", 80, t.throttle_a, t.throttle_b, { domain: [0, 100] }),
                pair("brake", "Brake", "%", 60, t.brake_a, t.brake_b, { step: true, domain: [0, 100], ticks: [0, 100] }),
              ]}
              markers={data.zones.map((z) => ({ at: z.start_m, label: z.label }))} />
          );
        }}
      </CompareBody>
    </Card>
  );
}
