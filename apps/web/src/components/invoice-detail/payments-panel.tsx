import { formatDate, formatEUR } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import type { InvoiceView } from "@/lib/data";

/** Payments list with paid/pending totals and a guarded “Registrar cobro” action. */
export function PaymentsPanel({ invoice, demo }: { invoice: InvoiceView; demo: boolean }) {
  const { paid, due, totals, payments } = invoice;
  const progress = totals.total > 0 ? Math.min(100, (paid / totals.total) * 100) : 0;
  const sorted = [...payments].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card className="flex flex-col gap-3 p-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Cobros</h2>
        <span className="text-sm">
          <strong>{formatEUR(paid)}</strong> de {formatEUR(totals.total)}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded bg-surface-muted" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de cobro">
        <div className="h-full bg-brand" style={{ width: `${progress}%` }} />
      </div>

      {sorted.length === 0 ? (
        <p className="border-t border-border pt-2.5 text-sm text-muted">Todavía no hay cobros registrados.</p>
      ) : (
        sorted.map((payment, index) => (
          <div
            key={payment.id}
            className="flex items-center justify-between gap-3 border-t border-border py-2.5 text-sm"
          >
            <span className="flex min-w-0 flex-col">
              <strong>Recibo {index + 1}</strong>
              <span className="text-[13px] text-muted">
                {formatDate(payment.date)} · {payment.method.toLowerCase()}
              </span>
            </span>
            <span className="shrink-0">{formatEUR(payment.amount)}</span>
          </div>
        ))
      )}

      {due > 0 && (
        <div className="flex items-center justify-between border-t border-dashed border-border-strong py-2.5 text-sm text-muted">
          <span>Pendiente</span>
          <span className="font-semibold text-[var(--chip-warn-fg)]">{formatEUR(due)}</span>
        </div>
      )}

      {due > 0 && (
        <DemoGuardButton
          demo={demo}
          variant="primary"
          className="w-full"
          title="El cobro no se registrará"
          message="En la demo no se guardan cobros. Crea tu cuenta para registrar pagos y llevar el control al día."
        >
          Registrar cobro
        </DemoGuardButton>
      )}
    </Card>
  );
}
