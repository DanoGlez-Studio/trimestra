import Link from "next/link";
import {
  formatEUR,
  indirectTaxTotal,
  INCOME_TAX_MODEL,
  quarterMonthsLabel,
  type QuarterSummary,
  type IndirectTaxEstimate,
} from "@trimestra/core";

export function QuarterCard({
  summary,
  indirectTaxes,
}: {
  summary: QuarterSummary;
  indirectTaxes: IndirectTaxEstimate[];
}) {
  const { year, quarter } = summary.ref;
  const total = summary.incomeTaxPrepayment + indirectTaxTotal(indirectTaxes);

  return (
    <section
      className="rise flex flex-col gap-3 rounded bg-chrome p-[18px] text-chrome-ink"
      aria-label="Trimestre en curso"
      style={{ animationDelay: "0.28s" }}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">
          T{quarter} · {year}
        </h2>
        <span className="text-xs text-chrome-muted">{quarterMonthsLabel(quarter)}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-chrome-soft">Ingresos</span>
        <span>{formatEUR(summary.income)}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-chrome-soft">Gastos deducibles</span>
        <span>{formatEUR(summary.deductibleExpenses)}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-chrome-soft">Rendimiento</span>
        <span>{formatEUR(summary.netIncome)}</span>
      </div>
      <div className="h-px bg-chrome-border" />
      <span className="text-xs font-semibold tracking-[.06em] text-brand">
        TOCARÁ PAGAR A HACIENDA (ESTIMADO)
      </span>
      <div className="flex justify-between text-sm">
        <span>
          Modelo {INCOME_TAX_MODEL} · IRPF
        </span>
        <span>{formatEUR(summary.incomeTaxPrepayment)}</span>
      </div>
      {indirectTaxes.map(({ model, tax, result }) => (
        <div key={model} className="flex justify-between text-sm">
          <span>
            Modelo {model} · {tax}
          </span>
          <span>{formatEUR(result)}</span>
        </div>
      ))}
      <div className="flex items-baseline justify-between border-t border-chrome-border pt-1.5">
        <span className="text-sm">Total</span>
        <span className="font-display text-[28px] font-bold">{formatEUR(total)}</span>
      </div>
      <Link href="/app/impuestos" className="text-sm font-semibold text-brand">
        Ver el detalle del trimestre →
      </Link>
    </section>
  );
}
