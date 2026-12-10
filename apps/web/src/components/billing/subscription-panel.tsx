import Link from "next/link";
import type { DemoSubscription } from "./demo-subscription";
import { PaymentMethodCard } from "./payment-method-card";
import { SubscriptionInvoices } from "./subscription-invoices";
import { SubscriptionPlanCard } from "./subscription-plan-card";
import { SubscriptionStatusBanner } from "./subscription-status-banner";

/** Full “Plan y facturación” body for `/app/suscripcion`. */
export function SubscriptionPanel({
  subscription,
  today,
  demo,
}: {
  subscription: DemoSubscription;
  today: string;
  demo: boolean;
}) {
  return (
    <div className="flex flex-col gap-[18px]">
      <Link href="/app/ajustes?tab=plan" className="text-sm text-muted no-underline hover:text-ink">
        ← Ajustes
      </Link>

      <SubscriptionStatusBanner subscription={subscription} today={today} demo={demo} />

      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4 max-md:grid-cols-1">
        <SubscriptionPlanCard subscription={subscription} today={today} demo={demo} />
        <PaymentMethodCard paymentMethod={subscription.paymentMethod} demo={demo} />
      </div>

      <SubscriptionInvoices invoices={subscription.invoices} demo={demo} />
    </div>
  );
}
