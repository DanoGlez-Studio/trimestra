import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { InvoiceStatusChip } from "@/components/ui/status-chip";
import type { InvoiceView } from "@/lib/data";

export function InvoiceTable({
  invoices,
  totalCount,
  hasFilters,
}: {
  invoices: readonly InvoiceView[];
  totalCount: number;
  hasFilters: boolean;
}) {
  if (invoices.length === 0) {
    if (hasFilters) {
      return (
        <EmptyState
          title="No hay facturas con estos filtros"
          hint="Prueba a cambiar el trimestre, el estado o el texto de búsqueda."
          actions={
            <ButtonLink href="/app/facturas" variant="secondary">
              Limpiar filtros
            </ButtonLink>
          }
        />
      );
    }
    return (
      <EmptyState
        title="Aún no tienes facturas"
        hint="Crea tu primera factura para empezar a llevar el control de tus ingresos."
        actions={<ButtonLink href="/app/facturas/nueva">Nueva factura</ButtonLink>}
      />
    );
  }

  return (
    <Card>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.04em] text-muted">
              <th className="py-3 pl-4 pr-2 font-semibold">Número</th>
              <th className="px-2 py-3 font-semibold">Fecha</th>
              <th className="px-2 py-3 font-semibold">Cliente</th>
              <th className="px-2 py-3 font-semibold">Vence</th>
              <th className="px-2 py-3 text-right font-semibold">Base</th>
              <th className="px-2 py-3 text-right font-semibold">Total</th>
              <th className="px-2 py-3 text-right font-semibold">Pendiente</th>
              <th className="py-3 pl-2 pr-4 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice, index) => {
              const href = `/app/facturas/${invoice.id}`;
              const isOverdue = invoice.displayStatus === "overdue";
              const isInactive = invoice.displayStatus === "draft" || invoice.displayStatus === "void";
              const showPending = !isInactive && invoice.due > 0;

              return (
                <tr
                  key={invoice.id}
                  className="rise row-hover border-t border-border"
                  style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
                >
                  <td className="p-0">
                    <Link
                      href={href}
                      className="block py-3 pl-4 pr-2 font-mono text-[13px] font-medium text-link hover:underline"
                    >
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block whitespace-nowrap px-2 py-3 text-ink">
                      {formatDate(invoice.date)}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block px-2 py-3 text-ink">
                      {invoice.client.name}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link
                      href={href}
                      tabIndex={-1}
                      className={`block whitespace-nowrap px-2 py-3 ${
                        isOverdue ? "font-medium text-danger" : invoice.dueDate ? "text-ink" : "text-muted"
                      }`}
                    >
                      {invoice.dueDate ? formatDate(invoice.dueDate) : "—"}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block whitespace-nowrap px-2 py-3 text-right text-ink">
                      {formatEUR(invoice.totals.base)}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link
                      href={href}
                      tabIndex={-1}
                      className="block whitespace-nowrap px-2 py-3 text-right font-semibold text-ink"
                    >
                      {formatEUR(invoice.totals.total)}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link
                      href={href}
                      tabIndex={-1}
                      className={`block whitespace-nowrap px-2 py-3 text-right ${
                        showPending ? (isOverdue ? "font-medium text-danger" : "text-ink") : "text-muted"
                      }`}
                    >
                      {showPending ? formatEUR(invoice.due) : "—"}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block py-3 pl-2 pr-4">
                      <InvoiceStatusChip status={invoice.displayStatus} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[13px] text-muted">
        <span>
          Mostrando {invoices.length} {invoices.length === 1 ? "factura" : "facturas"}
          {invoices.length !== totalCount ? ` de ${totalCount}` : ""}
        </span>
      </div>
    </Card>
  );
}
