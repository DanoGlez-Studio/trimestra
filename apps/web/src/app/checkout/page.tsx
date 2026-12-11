import { addDays } from "@trimestra/core";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutBillingForm } from "@/components/billing/checkout-billing-form";
import { CheckoutShell } from "@/components/billing/checkout-shell";
import { CheckoutSummary } from "@/components/billing/checkout-summary";
import { resolveCheckoutSelection, TRIAL_DAYS } from "@/components/billing/plans";
import { ListSkeleton } from "@/components/ui/states";
import { getBillingAccess } from "@/lib/billing/access";
import { checkCheckoutCode } from "@/lib/billing/checkout-code";
import { isAutomaticTaxEnabled } from "@/lib/billing/stripe";
import { isEnded } from "@/lib/billing/subscription";
import { getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Suscripción" };

interface CheckoutPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Hosted plan checkout (payment itself happens in Stripe Checkout). Plan and cycle live in the URL. */
export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <Suspense
      fallback={
        <CheckoutShell>
          <div className="w-full">
            <ListSkeleton rows={5} label="Cargando la suscripción" />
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
  const { enabled, complimentary, subscription } = await getBillingAccess();
  if (!demo && !enabled) redirect("/app");
  // Existing subscriptions change plan in the portal, not here.
  if (!isEnded(subscription?.status)) redirect("/app/suscripcion");
  if (complimentary) redirect("/app");

  const planRaw = firstParam(resolvedParams.plan);
  const cycleRaw = firstParam(resolvedParams.cycle);
  const { plan, cycle } = resolveCheckoutSelection(planRaw, cycleRaw);
  const trialEndsAt = subscription?.stripeSubscriptionId ? null : addDays(today, TRIAL_DAYS);

  const codeInput = (firstParam(resolvedParams.codigo) ?? "").trim().slice(0, 100);
  const code = codeInput && !demo ? await checkCheckoutCode(codeInput, subscription) : null;

  return (
    <CheckoutShell>
      <CheckoutBillingForm
        profile={profile}
        demo={demo}
        plan={plan}
        cycle={cycle}
        promoCode={code?.promo?.code ?? null}
        error={firstParam(resolvedParams.error) !== undefined}
      />
      <CheckoutSummary
        plan={plan}
        cycle={cycle}
        trialEndsAt={trialEndsAt}
        addsTax={isAutomaticTaxEnabled()}
        code={code}
        canUseCode={!demo}
      />
    </CheckoutShell>
  );
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
