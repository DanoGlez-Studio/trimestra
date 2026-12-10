import { formatDate, formatEUR, type InvoiceTotals, type TaxRate } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import { QuoteStatusChip } from "@/components/ui/status-chip";
import type { Quote } from "@/lib/data";

type QuoteWithTotals = Quote & { totals: InvoiceTotals };

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}

function lineLabel(description: string, quantity: number, unitPrice: number): string {
  if (quantity === 1) return description;
  return `${description} · ${quantity} × ${formatEUR(unitPrice)}`;
}

/** Client-facing quote body with accept/reject actions. */
export function QuoteDocument({
  quote,
  taxRate,
  demo,
}: {
  quote: QuoteWithTotals;
  taxRate: TaxRate;
  demo: boolean;
}) {
  const { totals, lines } = quote;
  const canRespond = quote.status === "sent";

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h1 className="font-display text-[26px] font-bold">
          Presupuesto <span className="font-mono text-2xl font-medium">{quote.number}</span>
        </h1>
        <QuoteStatusChip status={quote.status} />
      </div>

      <Card className="flex flex-col gap-2.5 p-6 text-sm">
        {lines.map((line, index) => (
          <div key={`${line.description}-${index}`} className="flex justify-between gap-3">
            <span>{lineLabel(line.description, line.quantity, line.unitPrice)}</span>
            <span className="shrink-0">{formatEUR(totals.lineTotals[index] ?? 0)}</span>
          </div>
        ))}

        <div className="flex justify-between border-t border-border pt-2">
          <span>{taxRate.label}</span>
          <span>{formatEUR(totals.tax)}</span>
        </div>
        {quote.irpfPercent > 0 ? (
          <div className="flex justify-between">
            <span>IRPF {formatPercent(quote.irpfPercent)} %</span>
            <span>−{formatEUR(totals.irpf)}</span>
          </div>
        ) : null}
        <div className="flex justify-between text-xl font-bold">
          <span>Total</span>
          <span>{formatEUR(totals.total)}</span>
        </div>
        <span className="text-muted">Válido hasta el {formatDate(quote.validUntil)}</span>
      </Card>

      {canRespond ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            Comentario (opcional)
            <textarea
              rows={3}
              name="comment"
              className="resize-y rounded border border-border-strong bg-bg px-3 py-3 text-sm text-ink outline-none focus:border-[var(--portal-accent)]"
            />
          </label>
          <div className="flex flex-wrap gap-2.5">
            <DemoGuardButton
              demo={demo}
              variant="primary"
              className="min-h-[50px] flex-[2_1_220px] !border-0 !bg-[var(--portal-accent)] text-[15px] font-bold text-white"
              title="La aceptación no se guardará"
              message="En la demo no se registran respuestas a presupuestos. Crea tu cuenta para que tus clientes puedan aceptar o rechazar desde el portal."
            >
              Aceptar presupuesto
            </DemoGuardButton>
            <DemoGuardButton
              demo={demo}
              variant="secondary"
              className="min-h-[50px] flex-[1_1_160px] text-[15px]"
              title="El rechazo no se guardará"
              message="En la demo no se registran respuestas a presupuestos. Crea tu cuenta para que tus clientes puedan aceptar o rechazar desde el portal."
            >
              Rechazar
            </DemoGuardButton>
          </div>
          <span className="text-xs text-muted">
            Al aceptar quedará registrada la fecha, la hora y tu email como confirmación.
          </span>
        </div>
      ) : null}
    </div>
  );
}
