import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import {
  getDemoSubscription,
  isSubscriptionStatus,
  type SubscriptionStatus,
} from "@/components/billing/demo-subscription";
import { SubscriptionPanel } from "@/components/billing/subscription-panel";
import { ListSkeleton } from "@/components/ui/states";
import { getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Suscripción" };

interface SubscriptionPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Hosted subscription management (UI only).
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
  const today = getToday();
  const demo = isDemo();
  const status = parseStatus(firstParam(resolvedParams.status));
  const subscription = getDemoSubscription(today, status);

  return (
    <>
      <PageHeader
        title="Plan y facturación"
        subtitle="Plan actual, método de pago y facturas de la suscripción"
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <SubscriptionPanel subscription={subscription} today={today} demo={demo} />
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
