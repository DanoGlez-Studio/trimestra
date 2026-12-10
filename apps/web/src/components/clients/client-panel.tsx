import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card, CardHeader, StatCard } from "@/components/ui/card";
import { InvoiceStatusChip, QuoteStatusChip } from "@/components/ui/status-chip";
import { EditClientButton } from "./client-form-dialog";
import {
  clientKindLabel,
  type ClientWithMetrics,
  type QuoteView,
} from "./filters";

const RECENT_INVOICE_LIMIT = 8;

/** Right-hand panel: fiscal data, KPIs, recent invoices and quotes for the selected client. */
export function ClientPanel({
  client,
  quotes,
  demo,
}: {
  client: ClientWithMetrics;
  quotes: readonly QuoteView[];
  demo: boolean;
}) {
  const { client: data, metrics, invoices } = client;
  const recentInvoices = invoices.slice(0, RECENT_INVOICE_LIMIT);
  const hasPending = metrics.pending > 0;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[18px]">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="font-display text-[28px] font-bold text-ink">{data.name}</h2>
          <span className="text-sm text-muted">{clientKindLabel(data.kind)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <EditClientButton demo={demo} client={data} />
          <DemoGuardButton
            demo={demo}
            variant="primary"
            className="border-0 bg-brand text-chrome"
            title="La invitación no se enviará"
            message="En la demo no se envían correos. Crea tu cuenta para invitar a tus clientes al portal de facturas."
          >
            Invitar al portal
          </DemoGuardButton>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
        <StatCard label="Facturado" value={formatEUR(metrics.invoicedBase)} />
        <StatCard
          label="Pendiente"
          value={
            <span className={hasPending ? "text-[var(--chip-warn-fg)]" : undefined}>
              {formatEUR(metrics.pending)}
            </span>
          }
        />
        <StatCard label="Nº facturas" value={String(metrics.activeInvoiceCount)} />
      </div>

      <Card className="grid grid-cols-3 gap-3.5 p-[18px] text-sm max-sm:grid-cols-1">
        <div>
          <div className="text-xs text-muted">NIF</div>
          <span className="font-mono">{data.nif}</span>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <div className="text-xs text-muted">Email</div>
          <a href={`mailto:${data.email}`} className="text-link hover:underline">
            {data.email}
          </a>
        </div>
        <div className="min-w-0 sm:col-span-3">
          <div className="text-xs text-muted">Dirección fiscal</div>
          <span className="text-ink">{data.address}</span>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Facturas (${metrics.invoiceCount})`}
          action={
            <Link href={`/app/facturas?client=${data.id}`} className="text-[13px] font-medium text-link hover:underline">
              Ver todas
            </Link>
          }
        />
        {recentInvoices.length === 0 ? (
          <p className="border-t border-border px-4 py-6 text-sm text-muted">Este cliente aún no tiene facturas.</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {recentInvoices.map((invoice) => (
              <li key={invoice.id}>
                <Link
                  href={`/app/facturas/${invoice.id}`}
                  className="row-hover grid grid-cols-[100px_110px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm max-sm:grid-cols-[1fr_auto] max-sm:gap-2"
                >
                  <span className="font-mono text-[13px] font-medium text-link">{invoice.number}</span>
                  <span className="text-ink max-sm:col-start-1 max-sm:row-start-2 max-sm:text-xs max-sm:text-muted">
                    {formatDate(invoice.date)}
                  </span>
                  <span className="max-sm:justify-self-end">
                    <InvoiceStatusChip status={invoice.displayStatus} />
                  </span>
                  <span className="justify-self-end font-semibold text-ink">
                    {formatEUR(invoice.totals.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title={`Presupuestos (${quotes.length})`}
          action={
            <Link
              href={`/app/presupuestos?client=${data.id}`}
              className="text-[13px] font-medium text-link hover:underline"
            >
              Ver todos
            </Link>
          }
        />
        {quotes.length === 0 ? (
          <p className="border-t border-border px-4 py-6 text-sm text-muted">
            No hay presupuestos para este cliente.
          </p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {quotes.map((quote) => (
              <li
                key={quote.id}
                className="grid grid-cols-[100px_110px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm max-sm:grid-cols-[1fr_auto] max-sm:gap-2"
              >
                <span className="font-mono text-[13px] font-medium text-ink">{quote.number}</span>
                <span className="text-ink max-sm:col-start-1 max-sm:row-start-2 max-sm:text-xs max-sm:text-muted">
                  {formatDate(quote.date)}
                </span>
                <span className="max-sm:justify-self-end">
                  <QuoteStatusChip status={quote.status} />
                </span>
                <span className="justify-self-end font-semibold text-ink">{formatEUR(quote.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
