import { formatDate, formatEUR, type InvoiceTotals } from "@trimestra/core";
import Link from "next/link";
import type { InvoiceView, Quote } from "@/lib/data";
import { portalLink } from "./theme";

type QuoteWithTotals = Quote & { totals: InvoiceTotals };

/** Highlight cards for unpaid invoices and quotes awaiting a reply. */
export function AttentionCards({
  query,
  unpaid,
  pendingQuote,
}: {
  /** `cliente=…` in the demo, empty elsewhere. */
  query: string;
  unpaid: InvoiceView | undefined;
  pendingQuote: QuoteWithTotals | undefined;
}) {
  if (!unpaid && !pendingQuote) return null;

  return (
    <div className="flex flex-wrap gap-4">
      {unpaid ? (
        <div className="flex flex-[1_1_320px] items-center justify-between gap-3 rounded bg-[var(--portal-accent)] p-5 text-white">
          <span className="flex flex-col gap-1">
            <span className="text-sm opacity-85">Pendiente de pago</span>
            <strong className="font-display text-3xl font-bold">{formatEUR(unpaid.due)}</strong>
            <span className="text-[13px] opacity-85">
              Factura {unpaid.number}
              {unpaid.dueDate ? ` · vence el ${formatDate(unpaid.dueDate)}` : ""}
            </span>
          </span>
          <Link
            href={portalLink(`/portal/facturas/${unpaid.id}`, query)}
            className="shrink-0 rounded bg-surface px-[18px] py-3 text-[15px] font-bold text-[var(--portal-accent)] no-underline"
          >
            Ver factura
          </Link>
        </div>
      ) : null}

      {pendingQuote ? (
        <div className="flex flex-[1_1_320px] items-center justify-between gap-3 rounded border border-border bg-surface p-5">
          <span className="flex flex-col gap-1">
            <span className="text-sm text-muted">Presupuesto esperando respuesta</span>
            <strong className="font-display text-[22px]">
              {pendingQuote.number} · {formatEUR(pendingQuote.totals.total)}
            </strong>
            <span className="text-[13px] text-muted">Válido hasta el {formatDate(pendingQuote.validUntil)}</span>
          </span>
          <Link
            href={portalLink(`/portal/presupuestos/${pendingQuote.id}`, query)}
            className="shrink-0 rounded border border-[var(--portal-accent)] px-4 py-[11px] text-sm font-semibold text-[var(--portal-accent)] no-underline"
          >
            Revisar
          </Link>
        </div>
      ) : null}
    </div>
  );
}
