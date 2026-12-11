import { formatEUR } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card, CardHeader } from "@/components/ui/card";
import type { SubscriptionInvoiceRow } from "./subscription-view";

/** Invoices of the Trimestra subscription. */
export function SubscriptionInvoices({
  invoices,
  demo,
}: {
  invoices: SubscriptionInvoiceRow[] | null;
  demo: boolean;
}) {
  return (
    <Card>
      <CardHeader title="Facturas de la suscripción" />
      {!invoices?.length ? (
        <p className="m-0 border-t border-border px-[18px] py-4 text-sm text-muted">
          {invoices ? "Todavía no hay facturas." : "No hemos podido cargar las facturas. Inténtalo más tarde."}
        </p>
      ) : null}
      <ul className="m-0 list-none p-0">
        {invoices?.map((invoice) => (
          <li
            key={invoice.id}
            className="row-hover grid grid-cols-[140px_1fr_120px_80px] items-center gap-3 border-t border-border px-[18px] py-3 text-sm max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:gap-y-1"
          >
            <span className="font-mono text-[13px] text-ink max-sm:col-start-1">{invoice.number}</span>
            <span className="text-ink max-sm:col-span-2 max-sm:row-start-2">{invoice.concept}</span>
            <span className="text-right font-semibold text-ink max-sm:col-start-2 max-sm:row-start-1">
              {formatEUR(invoice.totalCents)}
            </span>
            <div className="justify-self-end max-sm:col-start-2 max-sm:row-start-2">
              {demo ? (
                <DemoGuardButton
                  demo={demo}
                  variant="ghost"
                  className="px-0"
                  title="El PDF no se descargará"
                  message="En la demo no se generan facturas de suscripción. Crea tu cuenta en la versión alojada para descargar tus recibos."
                >
                  PDF
                </DemoGuardButton>
              ) : invoice.pdfUrl ? (
                <a href={invoice.pdfUrl} className="font-medium text-link">
                  PDF
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
