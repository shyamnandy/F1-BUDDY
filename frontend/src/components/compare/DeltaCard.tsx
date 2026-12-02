/** Delta over the lap (phase 8 remaining pages): the running gap between the two cars along the lap. */
import { AskAboutThis } from "../assistant/AskAboutThis";
import { StackedChart } from "../charts/StackedChart";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { CompareBody, lapsOf, type CompareProps } from "./shared";

export function DeltaCard(props: CompareProps) {
  const { a, b, query } = props;
  return (
    <Card title="Delta over the lap" subtitle={`Where ${a.acronym} gained and lost time against ${b.acronym}`}
      provenance={<Badge tone="approximate">Distance from integrated speed, ±~22 m</Badge>}
      actions={<AskAboutThis card="comparison_delta" driver={a.acronym} other={b.acronym} drivers={[a.car, b.car]}
        laps={lapsOf(query.data)} />}
      className="min-w-0">
      <CompareBody props={props} height="h-56">
        {(data) => (
          <StackedChart label={`Delta over the lap: ${a.acronym} against ${b.acronym} over distance`}
            x={data.trace.distance_m} xUnit="m"
            panels={[{
              id: "delta", label: `Gap (s): above zero, ${a.acronym} is behind`, unit: "s", height: 200, zeroLine: true,
              series: [{ key: "delta", label: "Gap", colour: a.colour, values: data.trace.delta_s }],
            }]}
            markers={data.zones.map((z) => ({ at: z.start_m, label: z.label }))} />
        )}
      </CompareBody>
    </Card>
  );
}
