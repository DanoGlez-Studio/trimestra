import { formatEUR } from "@trimestra/core";
import { StatCard } from "@/components/ui/card";
import type { ExpenseSummary } from "./filters";

export function ExpenseSummaryTiles({
  summary,
  periodLabel,
}: {
  summary: ExpenseSummary;
  periodLabel: string;
}) {
  const totalLabel = periodLabel ? `Total · ${periodLabel}` : "Total";
  const missingLabel =
    summary.missingReceipts === 1
      ? "1 factura que falta"
      : `${summary.missingReceipts} facturas que faltan`;

  return (
    <section
      aria-label="Resumen de gastos"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      <StatCard label={totalLabel} value={formatEUR(summary.total)} style={{ animationDelay: "0s" }} />
      <StatCard
        label="Deducible"
        value={formatEUR(summary.deductible)}
        style={{ animationDelay: "0.04s" }}
      />
      <StatCard
        label="Impuesto soportado"
        value={formatEUR(summary.taxSupported)}
        style={{ animationDelay: "0.08s" }}
      />
      {summary.missingReceipts > 0 ? (
        <div
          className="rise flex flex-col gap-1.5 rounded border border-[var(--chip-warn-fg)]/30 bg-surface p-[18px]"
          style={{ animationDelay: "0.12s" }}
        >
          <span className="text-[13px] text-[var(--chip-warn-fg)]">Facturas que faltan</span>
          <span className="font-display text-3xl font-bold text-[var(--chip-warn-fg)]">
            {summary.missingReceipts}
          </span>
          <span className="text-[13px] text-muted">{missingLabel}</span>
        </div>
      ) : (
        <StatCard
          label="Facturas que faltan"
          value="0"
          style={{ animationDelay: "0.12s" }}
        />
      )}
    </section>
  );
}
