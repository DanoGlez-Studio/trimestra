"use client";

import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { QuoteStatusChip } from "@/components/ui/status-chip";
import { convertQuoteToInvoice, setQuoteStatus } from "@/lib/actions/records";
import type { QuoteView } from "./filters";

export function QuoteTable({
  quotes,
  totalCount,
  hasFilters,
  demo,
  today,
}: {
  quotes: readonly QuoteView[];
  totalCount: number;
  hasFilters: boolean;
  demo: boolean;
  /** ISO date from the server (`getToday`), used when converting to an invoice. */
  today: string;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function runAction(quoteId: string, action: () => Promise<{ ok: true; data?: unknown } | { ok: false; error: string }>, okMessage: string) {
    if (pendingId) return;
    setPendingId(quoteId);
    setError(null);
    setSuccess(null);
    const result = await action();
    setPendingId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSuccess(okMessage);
    router.refresh();
  }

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
        actions={<ButtonLink href="/app/presupuestos/nuevo">Nuevo presupuesto</ButtonLink>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="m-0 rounded border border-[#f5c2c2] bg-[#fde7e7] px-3 py-2.5 text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="m-0 text-sm text-success">
          {success}
        </p>
      ) : null}

      <Card>
        <div className="relative overflow-x-auto">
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
                // There is no quote screen yet: the row opens its PDF.
                const pdf = { href: `/app/presupuestos/${quote.id}/pdf`, target: "_blank", rel: "noopener" };
                const isExpired = quote.status === "expired";
                const busy = pendingId === quote.id;

                return (
                  <tr
                    key={quote.id}
                    className="rise row-hover border-t border-border"
                    style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
                  >
                    <td className="p-0">
                      <a
                        {...pdf}
                        className="block py-3 pl-4 pr-2 font-mono text-[13px] font-medium text-link hover:underline"
                      >
                        {quote.number}
                      </a>
                    </td>
                    <td className="p-0">
                      <a {...pdf} tabIndex={-1} className="block whitespace-nowrap px-2 py-3 text-ink">
                        {formatDate(quote.date)}
                      </a>
                    </td>
                    <td className="p-0">
                      <a {...pdf} tabIndex={-1} className="block px-2 py-3 text-ink">
                        {quote.client.name}
                      </a>
                    </td>
                    <td className="p-0">
                      <a
                        {...pdf}
                        tabIndex={-1}
                        className={`block whitespace-nowrap px-2 py-3 ${
                          isExpired ? "font-medium text-danger" : "text-ink"
                        }`}
                      >
                        {formatDate(quote.validUntil)}
                      </a>
                    </td>
                    <td className="p-0">
                      <a
                        {...pdf}
                        tabIndex={-1}
                        className="block whitespace-nowrap px-2 py-3 text-right font-semibold text-ink"
                      >
                        {formatEUR(quote.totals.total)}
                      </a>
                    </td>
                    <td className="p-0">
                      <a {...pdf} tabIndex={-1} className="block px-2 py-3">
                        <QuoteStatusChip status={quote.status} />
                      </a>
                    </td>
                    <td className="px-2 py-2 pr-4">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          href={`/app/presupuestos/${quote.id}/pdf?download=1`}
                          className="inline-flex min-h-9 items-center rounded border border-border-strong bg-surface px-3 py-1.5 text-[13px] font-medium text-ink no-underline hover:bg-surface-muted"
                        >
                          PDF
                        </Link>
                        {quote.status === "draft" ? (
                          <DemoGuardButton
                            demo={demo}
                            variant="secondary"
                            className="min-h-9 px-3 py-1.5 text-[13px]"
                            title="No se marcará como enviado"
                            message="En la demo no se cambian estados. Crea tu cuenta para marcar presupuestos como enviados."
                            onAction={() => {
                              void runAction(
                                quote.id,
                                () => setQuoteStatus(quote.id, "sent"),
                                "Marcado como enviado.",
                              );
                            }}
                          >
                            {busy ? "Guardando…" : "Marcar como enviado"}
                          </DemoGuardButton>
                        ) : null}

                        {quote.status === "sent" ? (
                          <>
                            <DemoGuardButton
                              demo={demo}
                              variant="secondary"
                              className="min-h-9 px-3 py-1.5 text-[13px]"
                              title="No se marcará como aceptado"
                              message="En la demo no se cambian estados. Crea tu cuenta para aceptar o rechazar presupuestos."
                              onAction={() => {
                                void runAction(
                                  quote.id,
                                  () => setQuoteStatus(quote.id, "accepted"),
                                  "Presupuesto aceptado.",
                                );
                              }}
                            >
                              {busy ? "Guardando…" : "Aceptado"}
                            </DemoGuardButton>
                            <DemoGuardButton
                              demo={demo}
                              variant="secondary"
                              className="min-h-9 px-3 py-1.5 text-[13px]"
                              title="No se marcará como rechazado"
                              message="En la demo no se cambian estados. Crea tu cuenta para aceptar o rechazar presupuestos."
                              onAction={() => {
                                void runAction(
                                  quote.id,
                                  () => setQuoteStatus(quote.id, "rejected"),
                                  "Presupuesto rechazado.",
                                );
                              }}
                            >
                              {busy ? "Guardando…" : "Rechazado"}
                            </DemoGuardButton>
                          </>
                        ) : null}

                        {quote.status === "accepted" && quote.convertedInvoiceId ? (
                          <Link href={`/app/facturas/${quote.convertedInvoiceId}`} className="text-[13px] font-medium text-link">
                            Ver factura
                          </Link>
                        ) : null}
                        {quote.status === "accepted" && !quote.convertedInvoiceId ? (
                          <DemoGuardButton
                            demo={demo}
                            variant="secondary"
                            className="min-h-9 px-3 py-1.5 text-[13px]"
                            title="No se creará la factura"
                            message="En la demo no se convierten presupuestos. Crea tu cuenta para convertir un presupuesto aceptado en factura con un clic."
                            onAction={() => {
                              if (pendingId) return;
                              setPendingId(quote.id);
                              setError(null);
                              setSuccess(null);
                              void (async () => {
                                const result = await convertQuoteToInvoice(quote.id, today);
                                setPendingId(null);
                                if (!result.ok) {
                                  setError(result.error);
                                  return;
                                }
                                setSuccess("Factura creada.");
                                router.push(`/app/facturas/${result.data.invoiceId}`);
                                router.refresh();
                              })();
                            }}
                          >
                            {busy ? "Guardando…" : "Convertir en factura"}
                          </DemoGuardButton>
                        ) : null}
                      </div>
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
    </div>
  );
}
