import { StatCard } from "@/components/ui/card";
import { CountUp } from "./count-up";

export interface KpiValues {
  label: string;
  monthCents: number;
  yearCents: number;
  delay: string;
}

export function KpiCards({ monthLabel, year, kpis }: { monthLabel: string; year: number; kpis: KpiValues[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {kpis.map((kpi) => (
        <StatCard
          key={kpi.label}
          label={`${kpi.label} · ${monthLabel}`}
          value={<CountUp cents={kpi.monthCents} />}
          footer={
            <>
              Año {year}:{" "}
              <strong className="text-ink">
                <CountUp cents={kpi.yearCents} />
              </strong>
            </>
          }
          style={{ animationDelay: kpi.delay }}
        />
      ))}
    </div>
  );
}
