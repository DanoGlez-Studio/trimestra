import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AdminTable } from "@/components/admin/admin-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { PremiumActions } from "@/components/admin/premium-actions";
import { SubscriptionActions } from "@/components/admin/subscription-actions";
import { SubscriptionStatusChip } from "@/components/admin/subscription-status";
import { PageHeader } from "@/components/app/page-header";
import { PLANS } from "@/components/billing/plans";
import { subscriptionPriceLabel } from "@/components/billing/subscription-view";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin/access";
import { getAdminUser } from "@/lib/admin/data";
import { lastDayInSpain } from "@/lib/billing/discounts";
import { keepsCharging, premiumDurationLabel } from "@/lib/billing/premium";
import { getToday } from "@/lib/data";

export const metadata = { title: "Suscripción de una persona", robots: { index: false } };

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const person = await getAdminUser((await params).id);
  if (!person) notFound();
  const { subscription, premium, view, stripeUrl } = person;
  const trialing = subscription?.status === "trialing";

  return (
    <>
      <PageHeader title={person.name || person.email} subtitle={person.email} />
      <main className="flex flex-col gap-5 px-7 py-6 max-sm:px-4">
        <AdminTabs current="personas" />
        <Link href="/app/admin" className="text-sm text-muted no-underline hover:text-ink">
          ← Personas y planes
        </Link>

        <Card>
          <CardHeader
            title="Suscripción"
            action={
              stripeUrl && (
                <a href={stripeUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-link">
                  Ver en Stripe
                </a>
              )
            }
          />
          {view ? (
            <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4 px-[18px] pb-[18px] text-sm">
              <Detail label="Plan">
                {PLANS[view.planId].name} · {subscriptionPriceLabel(view.planId, view.cycle)}
              </Detail>
              <Detail label="Estado">
                <SubscriptionStatusChip status={subscription!.status!} />
              </Detail>
              {trialing && <Detail label="Fin de la prueba">{formatDate(view.trialEndsAt)}</Detail>}
              <Detail label={view.cancelAtPeriodEnd ? "Acceso hasta (no se renovará)" : "Próximo cobro"}>
                {formatDate(view.periodEnd)}
              </Detail>
              <Detail label="Descuento">{view.discount ?? "Ninguno"}</Detail>
              {subscription!.promoCode && <Detail label="Código usado">{subscription!.promoCode}</Detail>}
              <Detail label="Método de pago">{view.paymentMethod ?? "Sin datos"}</Detail>
            </dl>
          ) : (
            <p className="m-0 flex flex-wrap items-center gap-2 px-[18px] pb-[18px] text-sm text-muted">
              No tiene una suscripción en marcha.
              {subscription?.status && <SubscriptionStatusChip status={subscription.status} />}
            </p>
          )}
        </Card>

        <Card>
          <CardHeader title="Acceso premium" />
          <p className="m-0 px-[18px] pb-3 text-sm text-muted">
            {premium ? `Lo tiene todo incluido sin pagar, ${premiumDurationLabel(premium)}.` : "No tiene acceso premium."}
          </p>
          <PremiumActions
            userId={person.id}
            active={premium !== null}
            lastDay={premium?.endsAt ? lastDayInSpain(premium.endsAt) : null}
            blocked={keepsCharging(subscription)}
            today={getToday()}
          />
        </Card>

        {view && (
          <Card>
            <CardHeader title="Gestionar" />
            <SubscriptionActions
              subscription={{
                userId: person.id,
                trialing,
                trialEndsAt: view.trialEndsAt,
                periodEnd: view.periodEnd,
                cancelAtPeriodEnd: view.cancelAtPeriodEnd,
                discount: view.discount,
              }}
            />
          </Card>
        )}

        {view && (
          <Card>
            <CardHeader title="Facturas de la suscripción" />
            {view.invoices?.length ? (
              <AdminTable label="Facturas de la suscripción" columns={["Número", "Concepto", "Fecha", "Total", "PDF"]}>
                {view.invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="whitespace-nowrap font-mono text-[13px]">{invoice.number}</td>
                    <td>{invoice.concept}</td>
                    <td className="whitespace-nowrap">{formatDate(invoice.date)}</td>
                    <td className="whitespace-nowrap">{formatEUR(invoice.totalCents)}</td>
                    <td>
                      {invoice.pdfUrl && (
                        <a href={invoice.pdfUrl} className="font-semibold text-link" aria-label={`PDF de ${invoice.number}`}>
                          Descargar
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </AdminTable>
            ) : (
              <p className="m-0 px-[18px] pb-[18px] text-sm text-muted">
                {view.invoices ? "Todavía no hay facturas." : "No hemos podido cargar las facturas."}
              </p>
            )}
          </Card>
        )}
      </main>
    </>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="m-0 font-medium text-ink">{children}</dd>
    </div>
  );
}
