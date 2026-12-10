import { formatEUR, monthShort } from "@trimestra/core";
import { Card } from "@/components/ui/card";

export interface MonthBar {
  income: number;
  expenses: number;
}

const CHART_HEIGHT_PX = 200;

export function MonthChart({ year, months }: { year: number; months: MonthBar[] }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expenses]));

  return (
    <Card className="rise flex flex-col gap-3.5 p-[18px]" aria-label="Ingresos y gastos por mes" style={{ animationDelay: "0.2s" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">Ingresos y gastos · {year}</h2>
        <span className="flex gap-3.5 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 bg-brand-blue" aria-hidden="true" />
            Ingresos
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 bg-brand" aria-hidden="true" />
            Gastos
          </span>
        </span>
      </div>
      <div className="flex h-[220px] items-end gap-2.5 border-b border-border pt-2.5">
        {months.map((m, i) => {
          const label = monthShort(i);
          const tip = `${label}: ingresos ${formatEUR(m.income)}, gastos ${formatEUR(m.expenses)}`;
          const hi = Math.round((m.income / max) * CHART_HEIGHT_PX);
          const hg = Math.round((m.expenses / max) * CHART_HEIGHT_PX);
          return (
            <div
              key={label}
              title={tip}
              className="flex h-full flex-1 items-end justify-center gap-[3px]"
            >
              <span
                className="grow w-[42%] rounded-t-[2px] bg-brand-blue"
                style={{
                  height: `${hi}px`,
                  animationDelay: `${(0.3 + i * 0.04).toFixed(2)}s`,
                }}
              />
              <span
                className="grow w-[42%] rounded-t-[2px] bg-brand"
                style={{
                  height: `${hg}px`,
                  animationDelay: `${(0.34 + i * 0.04).toFixed(2)}s`,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2.5">
        {months.map((_, i) => (
          <span key={monthShort(i)} className="flex-1 text-center text-[11px] text-muted">
            {monthShort(i)}
          </span>
        ))}
      </div>
    </Card>
  );
}
