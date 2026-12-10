import { formatEUR } from "@trimestra/core";
import { StatCard } from "@/components/ui/card";
import type { InvoiceSummary } from "./filters";

export function InvoiceSummaryTiles({
  summary,
  periodLabel,
}: {
  summary: InvoiceSummary;
  periodLabel: string;
}) {
  const invoicedLabel = periodLabel ? `Facturado · ${periodLabel}` : "Facturado";

  return (
    <section
      aria-label="Resumen de facturas"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      <StatCard
        label={invoicedLabel}
        value={formatEUR(summary.invoiced)}
        style={{ animationDelay: "0s" }}
      />
      <StatCard
        label="Cobrado"
        value={<span className="text-success">{formatEUR(summary.collected)}</span>}
        style={{ animationDelay: "0.04s" }}
      />
      <StatCard
        label="Pendiente"
        value={formatEUR(summary.pending)}
        style={{ animationDelay: "0.08s" }}
      />
      {summary.overdue > 0 ? (
        <div
          className="rise flex flex-col gap-1.5 rounded border border-danger/40 bg-surface p-[18px]"
          style={{ animationDelay: "0.12s" }}
        >
          <span className="text-[13px] text-danger">Vencido</span>
          <span className="font-display text-3xl font-bold text-danger">
            {formatEUR(summary.overdue)}
          </span>
        </div>
      ) : (
        <StatCard
          label="Vencido"
          value={formatEUR(0)}
          style={{ animationDelay: "0.12s" }}
        />
      )}
    </section>
  );
}
