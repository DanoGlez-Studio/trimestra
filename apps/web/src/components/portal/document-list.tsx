import { formatDate, formatEUR, type InvoiceTotals } from "@trimestra/core";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { InvoiceStatusChip, QuoteStatusChip } from "@/components/ui/status-chip";
import type { InvoiceView, Quote } from "@/lib/data";
import type { PortalTab } from "./document-tabs";
import { clientQuery } from "./theme";

type QuoteWithTotals = Quote & { totals: InvoiceTotals };

export interface PortalReceipt {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  date: string;
  amount: number;
}

function Row({
  href,
  number,
  date,
  status,
  total,
  action,
  index,
}: {
  href: string;
  number: string;
  date: string;
  status: ReactNode;
  total: string;
  action: string;
  index: number;
}) {
  return (
    <div
      className="rise row-hover grid grid-cols-[120px_120px_minmax(0,1fr)_130px_110px] items-center gap-3 border-t border-border px-[18px] py-3.5 text-sm max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:gap-y-1"
      style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
    >
      <strong className="font-semibold max-sm:col-start-1">{number}</strong>
      <span className="text-muted max-sm:col-start-1 max-sm:row-start-2 max-sm:text-[13px]">{date}</span>
      <span className="max-sm:col-start-2 max-sm:row-span-2 max-sm:justify-self-end">{status}</span>
      <span className="text-right font-semibold max-sm:hidden">{total}</span>
      <Link
        href={href}
        className="text-right font-semibold text-[var(--portal-accent)] no-underline hover:underline max-sm:hidden"
      >
        {action}
      </Link>
      <span className="hidden text-right font-semibold max-sm:col-start-1 max-sm:row-start-3">{total}</span>
      <Link
        href={href}
        className="hidden font-semibold text-[var(--portal-accent)] no-underline hover:underline max-sm:col-start-2 max-sm:row-start-3 max-sm:justify-self-end"
      >
        {action}
      </Link>
    </div>
  );
}

export function DocumentList({
  tab,
  clientId,
  invoices,
  quotes,
  receipts,
}: {
  tab: PortalTab;
  clientId: string;
  invoices: InvoiceView[];
  quotes: QuoteWithTotals[];
  receipts: PortalReceipt[];
}) {
  if (tab === "facturas") {
    if (invoices.length === 0) {
      return <EmptyState title="No hay facturas" hint="Cuando te emitan una factura, aparecerá aquí." />;
    }
    return (
      <Card>
        {invoices.map((invoice, index) => {
          const unpaid = invoice.due > 0 && invoice.displayStatus !== "void";
          return (
            <Row
              key={invoice.id}
              index={index}
              href={`/portal/facturas/${invoice.id}?${clientQuery(clientId)}`}
              number={invoice.number}
              date={formatDate(invoice.date)}
              status={<InvoiceStatusChip status={invoice.displayStatus} />}
              total={formatEUR(invoice.totals.total)}
              action={unpaid ? "Pagar" : "Ver"}
            />
          );
        })}
      </Card>
    );
  }

  if (tab === "presupuestos") {
    if (quotes.length === 0) {
      return <EmptyState title="No hay presupuestos" hint="Los presupuestos que te envíen aparecerán en esta lista." />;
    }
    return (
      <Card>
        {quotes.map((quote, index) => (
          <Row
            key={quote.id}
            index={index}
            href={`/portal/presupuestos/${quote.id}?${clientQuery(clientId)}`}
            number={quote.number}
            date={formatDate(quote.date)}
            status={<QuoteStatusChip status={quote.status} />}
            total={formatEUR(quote.totals.total)}
            action={quote.status === "sent" ? "Revisar" : "Ver"}
          />
        ))}
      </Card>
    );
  }

  if (receipts.length === 0) {
    return <EmptyState title="No hay recibos" hint="Los cobros registrados generarán un recibo descargable." />;
  }

  return (
    <Card>
      {receipts.map((receipt, index) => (
        <Row
          key={receipt.id}
          index={index}
          href={`/portal/facturas/${receipt.invoiceId}?${clientQuery(clientId)}`}
          number={`Recibo ${receipt.invoiceNumber}`}
          date={formatDate(receipt.date)}
          status={<InvoiceStatusChip status="paid" />}
          total={formatEUR(receipt.amount)}
          action="Ver"
        />
      ))}
    </Card>
  );
}
