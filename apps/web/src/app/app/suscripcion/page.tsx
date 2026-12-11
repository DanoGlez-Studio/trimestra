import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { BillingPortalButton } from "@/components/billing/billing-portal-button";
import { getDemoSubscription, isSubscriptionStatus } from "@/components/billing/demo-subscription";
import { SubscriptionPanel } from "@/components/billing/subscription-panel";
import type { SubscriptionStatus } from "@/components/billing/subscription-view";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ListSkeleton } from "@/components/ui/states";
import { getBillingAccess } from "@/lib/billing/access";
import { premiumDurationLabel } from "@/lib/billing/premium";
import { getSubscriptionView } from "@/lib/billing/view";
import { getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Suscripción" };

interface SubscriptionPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Hosted subscription. Changes happen in the Stripe customer portal.
 * Demo status variants: `?status=trial|active|past_due` (default: trial).
 */
export default function SubscriptionPage({ searchParams }: SubscriptionPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Plan y facturación" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando suscripción" />
          </main>
        </>
      }
    >
      <SubscriptionContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SubscriptionContent({ searchParams }: SubscriptionPageProps) {
  const resolvedParams = await searchParams;
  const demo = isDemo();
  const status = parseStatus(firstParam(resolvedParams.status));
  const { enabled, complimentary, subscription: row } = await getBillingAccess();
  // After the request-time read above: the date cannot be prerendered.
  const today = getToday();
  if (!demo && !enabled) redirect("/app");
  const subscription = demo ? getDemoSubscription(today, status) : await getSubscriptionView(row);
  const error = firstParam(resolvedParams.error);

  return (
    <>
      <PageHeader
        title="Plan y facturación"
        subtitle="Plan actual, método de pago y facturas de la suscripción"
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        {error ? (
          <p role="alert" className="m-0 text-sm text-danger">
            {error === "owner"
              ? "Solo la persona titular puede gestionar la suscripción."
              : "No hemos podido abrir la página de gestión. Inténtalo de nuevo en unos minutos."}
          </p>
        ) : null}
        {subscription ? (
          <SubscriptionPanel subscription={subscription} today={today} demo={demo} />
        ) : complimentary ? (
          <Card className="flex flex-col items-start gap-3 p-[22px]">
            <h2 className="m-0 text-lg font-semibold text-ink">
              {complimentary.reason === "admin" ? "Tienes acceso completo" : "Tienes acceso premium"}
            </h2>
            <p className="m-0 text-sm text-muted">
              {complimentary.reason === "admin"
                ? "Administras Trimestra, así que tu cuenta no necesita suscripción ni método de pago."
                : `Lo tienes todo incluido, ${premiumDurationLabel(complimentary)}. No pagas nada ni necesitas un método de pago.`}
            </p>
            {row?.stripeSubscriptionId ? (
              <BillingPortalButton demo={demo} title="" message="">
                Ver facturas anteriores
              </BillingPortalButton>
            ) : null}
          </Card>
        ) : (
          <Card className="flex flex-col items-start gap-3 p-[22px]">
            <h2 className="m-0 text-lg font-semibold text-ink">No tienes una suscripción activa</h2>
            <p className="m-0 text-sm text-muted">
              Puedes consultar y descargar tus datos. Para crear o modificar, elige un plan.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <ButtonLink href="/checkout">Elegir plan</ButtonLink>
              {row?.stripeSubscriptionId ? (
                <BillingPortalButton demo={demo} title="" message="">
                  Ver facturas anteriores
                </BillingPortalButton>
              ) : null}
            </div>
          </Card>
        )}
      </main>
    </>
  );
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseStatus(value: string | undefined): SubscriptionStatus {
  return isSubscriptionStatus(value) ? value : "trial";
}
