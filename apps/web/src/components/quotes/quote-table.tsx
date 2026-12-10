import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { QuoteStatusChip } from "@/components/ui/status-chip";
import type { QuoteView } from "./filters";

export function QuoteTable({
  quotes,
  totalCount,
  hasFilters,
  demo,
}: {
  quotes: readonly QuoteView[];
  totalCount: number;
  hasFilters: boolean;
  demo: boolean;
}) {
  if (quotes.length === 0) {
    if (hasFilters) {
      return (
        <EmptyState
          title="No hay presupuestos con estos filtros"
          hint="Prueba a cambiar el estado, el cliente o el texto de búsqueda."
          actions={
            <ButtonLink href="/app/presupuestos" variant="secondary">
              Limpiar filtros
            </ButtonLink>
          }
        />
      );
    }
    return (
      <EmptyState
        title="Aún no tienes presupuestos"
        hint="Crea tu primer presupuesto para enviarlo a un cliente y convertirlo en factura cuando lo acepte."
        actions={<ButtonLink href="/app/presupuestos/nuevo">+ Nuevo presupuesto</ButtonLink>}
      />
    );
  }

  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.04em] text-muted">
              <th className="py-3 pl-4 pr-2 font-semibold">Número</th>
              <th className="px-2 py-3 font-semibold">Fecha</th>
              <th className="px-2 py-3 font-semibold">Cliente</th>
              <th className="px-2 py-3 font-semibold">Válido hasta</th>
              <th className="px-2 py-3 text-right font-semibold">Total</th>
              <th className="px-2 py-3 font-semibold">Estado</th>
              <th className="py-3 pl-2 pr-4 font-semibold">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((quote, index) => {
              const href = `/app/presupuestos/${quote.id}`;
              const isExpired = quote.status === "expired";

              return (
                <tr
                  key={quote.id}
                  className="rise row-hover border-t border-border"
                  style={{ animationDelay: `${(index * 0.03).toFixed(2)}s` }}
                >
                  <td className="p-0">
                    <Link
                      href={href}
                      className="block py-3 pl-4 pr-2 font-mono text-[13px] font-medium text-link hover:underline"
                    >
                      {quote.number}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block whitespace-nowrap px-2 py-3 text-ink">
                      {formatDate(quote.date)}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block px-2 py-3 text-ink">
                      {quote.client.name}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link
                      href={href}
                      tabIndex={-1}
                      className={`block whitespace-nowrap px-2 py-3 ${
                        isExpired ? "font-medium text-danger" : "text-ink"
                      }`}
                    >
                      {formatDate(quote.validUntil)}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link
                      href={href}
                      tabIndex={-1}
                      className="block whitespace-nowrap px-2 py-3 text-right font-semibold text-ink"
                    >
                      {formatEUR(quote.totals.total)}
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={href} tabIndex={-1} className="block px-2 py-3">
                      <QuoteStatusChip status={quote.status} />
                    </Link>
                  </td>
                  <td className="px-2 py-2 pr-4">
                    {quote.status === "accepted" ? (
                      <DemoGuardButton
                        demo={demo}
                        variant="secondary"
                        className="min-h-9 px-3 py-1.5 text-[13px]"
                        title="No se creará la factura"
                        message="En la demo no se convierten presupuestos. Crea tu cuenta para convertir un presupuesto aceptado en factura con un clic."
                      >
                        Convertir en factura
                      </DemoGuardButton>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[13px] text-muted">
        <span>
          Mostrando {quotes.length} {quotes.length === 1 ? "presupuesto" : "presupuestos"}
          {quotes.length !== totalCount ? ` de ${totalCount}` : ""}
        </span>
      </div>
    </Card>
  );
}
