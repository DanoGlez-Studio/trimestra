import { formatDate, formatEUR, type TaxRate } from "@trimestra/core";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InvoiceStatusChip } from "@/components/ui/status-chip";
import type { InvoiceView, Profile } from "@/lib/data";

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}

function lineLabel(description: string, quantity: number, unitPrice: number): string {
  if (quantity === 1) return description;
  return `${description} · ${quantity} × ${formatEUR(unitPrice)}`;
}

/** Client-facing invoice body (lines, totals, exemption). */
export function InvoiceDocument({
  invoice,
  profile,
  taxRate,
  pdfHref,
}: {
  invoice: InvoiceView;
  profile: Profile;
  taxRate: TaxRate;
  pdfHref: string;
}) {
  const { totals, lines } = invoice;

  return (
    <Card className="flex flex-col gap-4 p-7 text-sm max-sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h1 className="font-display text-2xl font-bold">
          Factura <span className="font-mono text-[22px] font-medium">{invoice.number}</span>
        </h1>
        <InvoiceStatusChip status={invoice.displayStatus} />
      </div>

      <div className="grid grid-cols-3 gap-3 text-muted max-sm:grid-cols-1">
        <span>
          Fecha
          <br />
          <strong className="text-ink">{formatDate(invoice.date)}</strong>
        </span>
        <span>
          Vencimiento
          <br />
          <strong className="text-ink">{invoice.dueDate ? formatDate(invoice.dueDate) : "—"}</strong>
        </span>
        <span>
          Emisor
          <br />
          <strong className="text-ink">{profile.name}</strong>
        </span>
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        {lines.map((line, index) => (
          <div key={`${line.description}-${index}`} className="flex justify-between gap-3">
            <span>{lineLabel(line.description, line.quantity, line.unitPrice)}</span>
            <span className="shrink-0">{formatEUR(totals.lineTotals[index] ?? 0)}</span>
          </div>
        ))}
      </div>

      <div className="ml-auto flex w-[55%] min-w-[200px] flex-col gap-1.5 border-t border-border pt-2.5 max-sm:w-full">
        <div className="flex justify-between">
          <span>Base imponible</span>
          <span>{formatEUR(totals.base)}</span>
        </div>
        <div className="flex justify-between">
          <span>{taxRate.label}</span>
          <span>{formatEUR(totals.tax)}</span>
        </div>
        {invoice.irpfPercent > 0 ? (
          <div className="flex justify-between">
            <span>IRPF {formatPercent(invoice.irpfPercent)} %</span>
            <span>−{formatEUR(totals.irpf)}</span>
          </div>
        ) : null}
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>{formatEUR(totals.total)}</span>
        </div>
      </div>

      {invoice.exemptionNote ? <p className="text-muted">{invoice.exemptionNote}</p> : null}

      <a href={pdfHref} className={buttonClass("secondary", "self-start no-underline")}>
        Descargar PDF
      </a>
    </Card>
  );
}
