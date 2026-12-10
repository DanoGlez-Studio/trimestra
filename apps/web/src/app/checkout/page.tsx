import { addDays } from "@trimestra/core";
import { Suspense } from "react";
import { CheckoutBillingForm } from "@/components/billing/checkout-billing-form";
import { CheckoutShell } from "@/components/billing/checkout-shell";
import { CheckoutSummary } from "@/components/billing/checkout-summary";
import { resolveCheckoutSelection, TRIAL_DAYS } from "@/components/billing/plans";
import { ListSkeleton } from "@/components/ui/states";
import { getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Checkout" };

interface CheckoutPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Hosted plan checkout (UI only; Stripe comes later). Filters live in the URL. */
export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <Suspense
      fallback={
        <CheckoutShell>
          <div className="w-full">
            <ListSkeleton rows={5} label="Cargando checkout" />
          </div>
        </CheckoutShell>
      }
    >
      <CheckoutContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CheckoutContent({ searchParams }: CheckoutPageProps) {
  const [profile, resolvedParams] = await Promise.all([getProfile(), searchParams]);
  const today = getToday();
  const demo = isDemo();

  const planRaw = firstParam(resolvedParams.plan);
  const cycleRaw = firstParam(resolvedParams.cycle);
  const { plan, cycle } = resolveCheckoutSelection(planRaw, cycleRaw);
  const trialEndsAt = addDays(today, TRIAL_DAYS);

  return (
    <CheckoutShell>
      <CheckoutBillingForm profile={profile} demo={demo} />
      <CheckoutSummary plan={plan} cycle={cycle} trialEndsAt={trialEndsAt} />
    </CheckoutShell>
  );
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
