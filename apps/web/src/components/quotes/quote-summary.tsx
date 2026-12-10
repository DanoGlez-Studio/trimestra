import { formatEUR } from "@trimestra/core";
import { StatCard } from "@/components/ui/card";
import type { QuoteSummary } from "./filters";

export function QuoteSummaryTiles({ summary }: { summary: QuoteSummary }) {
  const conversionLabel =
    summary.conversionRate === null ? "—" : `${summary.conversionRate} %`;

  return (
    <section
      aria-label="Resumen de presupuestos"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <StatCard
        label="Enviados pendientes"
        value={String(summary.sentPending)}
        footer={
          summary.sentPending > 0 ? formatEUR(summary.sentPendingAmount) : "Ninguno a la espera"
        }
        style={{ animationDelay: "0s" }}
      />
      <StatCard
        label="Aceptados"
        value={<span className="text-success">{summary.accepted}</span>}
        footer={summary.accepted > 0 ? formatEUR(summary.acceptedAmount) : undefined}
        style={{ animationDelay: "0.04s" }}
      />
      <StatCard
        label="Tasa de conversión"
        value={conversionLabel}
        footer="Aceptados sobre no borrador"
        style={{ animationDelay: "0.08s" }}
      />
    </section>
  );
}
