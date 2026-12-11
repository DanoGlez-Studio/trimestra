import { formatDate, formatEUR, type InvoiceTotals, type TaxRate } from "@trimestra/core";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QuoteStatusChip } from "@/components/ui/status-chip";
import type { Quote } from "@/lib/data";
import { QuoteResponse } from "./quote-response";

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
  expired,
  pdfHref,
}: {
  quote: QuoteWithTotals;
  taxRate: TaxRate;
  demo: boolean;
  expired: boolean;
  pdfHref: string;
}) {
  const { totals, lines } = quote;
  const canRespond = quote.status === "sent" && !expired;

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

      {canRespond ? <QuoteResponse quoteId={quote.id} demo={demo} /> : null}
      {quote.status === "sent" && expired ? (
        <p className="text-sm text-muted">Este presupuesto ha caducado. Si todavía te interesa, pide uno nuevo.</p>
      ) : null}
      {quote.response ? (
        <p className="text-sm text-muted">
          {quote.status === "accepted" ? "Lo aceptaste" : "Lo rechazaste"} el {formatDate(quote.response.at.slice(0, 10))}
          {quote.response.comment ? `. Tu comentario: «${quote.response.comment}»` : "."}
        </p>
      ) : null}
      <a href={pdfHref} className={buttonClass("secondary", "self-start no-underline")}>
        Descargar PDF
      </a>
    </div>
  );
}
