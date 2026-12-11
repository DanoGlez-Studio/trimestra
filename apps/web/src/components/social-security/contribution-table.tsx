import { formatDate, formatEUR } from "@trimestra/core";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import type { ContributionRow } from "./summary";

/** Monthly RETA contribution list with receipt status. */
export function ContributionTable({ rows }: { rows: readonly ContributionRow[] }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Aún no hay cuotas de Seguridad Social"
        hint="Cuando registres gastos con la categoría Seguridad Social aparecerán aquí."
      />
    );
  }

  return (
    <Card>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.04em] text-muted">
              <th className="py-3 pl-4 pr-2 font-semibold">Mes</th>
              <th className="px-2 py-3 font-semibold">Concepto</th>
              <th className="px-2 py-3 font-semibold">Fecha de cargo</th>
              <th className="px-2 py-3 text-right font-semibold">Importe</th>
              <th className="py-3 pl-2 pr-4 font-semibold">Justificante</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.id}
                className="rise row-hover border-t border-border"
                style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
              >
                <td className="py-3 pl-4 pr-2 font-medium text-ink">{row.monthLabel}</td>
                <td className="px-2 py-3 text-muted">{row.concept}</td>
                <td className="whitespace-nowrap px-2 py-3 text-ink">{formatDate(row.chargeDate)}</td>
                <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-ink">
                  {formatEUR(row.amount)}
                </td>
                <td
                  className={`py-3 pl-2 pr-4 text-[13px] ${
                    row.receiptPending ? "text-warning-text" : "text-muted"
                  }`}
                >
                  {row.receiptPending ? "Pendiente" : "Con justificante"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
