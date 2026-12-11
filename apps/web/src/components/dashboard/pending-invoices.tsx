import Link from "next/link";
import { formatEUR, type InvoiceStatus } from "@trimestra/core";
import { Card, CardHeader } from "@/components/ui/card";
import { InvoiceStatusChip } from "@/components/ui/status-chip";
import { EmptyState } from "@/components/ui/states";
import { ButtonLink } from "@/components/ui/button";

export interface PendingInvoiceRow {
  id: string;
  number: string;
  clientName: string;
  displayStatus: InvoiceStatus;
  due: number;
}

export function PendingInvoices({ totalDue, invoices }: { totalDue: number; invoices: PendingInvoiceRow[] }) {
  return (
    <Card aria-label="Pendientes de cobro" className="flex flex-col">
      <CardHeader
        title={`Pendiente de cobro · ${formatEUR(totalDue)}`}
        action={
          <Link href="/app/facturas" className="text-sm text-link">
            Ver todas
          </Link>
        }
      />
      {invoices.length === 0 ? (
        <div className="border-t border-border p-[18px]">
          <EmptyState
            title="No hay cobros pendientes"
            hint="Cuando emitas una factura, aparecerá aquí hasta que la cobres."
            actions={<ButtonLink href="/app/facturas/nueva">Nueva factura</ButtonLink>}
          />
        </div>
      ) : (
        invoices.map((inv, i) => (
          <Link
            key={inv.id}
            href={`/app/facturas/${inv.id}`}
            className="rise row-hover grid grid-cols-[90px_minmax(0,1fr)_auto_auto] items-center gap-3 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-y-1 border-t border-border px-[18px] py-3 text-sm text-ink no-underline"
            style={{ animationDelay: `${(0.4 + i * 0.04).toFixed(2)}s` }}
          >
            <span className="font-mono text-[13px] text-muted max-sm:order-3">{inv.number}</span>
            <span className="truncate">{inv.clientName}</span>
            <span className="max-sm:order-4 max-sm:justify-self-end">
              <InvoiceStatusChip status={inv.displayStatus} />
            </span>
            <span className="min-w-24 text-right max-sm:order-2">{formatEUR(inv.due)}</span>
          </Link>
        ))
      )}
    </Card>
  );
}
