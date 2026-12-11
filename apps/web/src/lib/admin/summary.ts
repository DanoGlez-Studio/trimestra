import { isBillingCycle, isPlanId, planPriceCents, PLANS } from "@/components/billing/plans";

export interface SubscriptionSummaryRow {
  status: string | null;
  planId: string | null;
  cycle: string | null;
}

export interface SubscriptionSummary {
  active: number;
  trialing: number;
  pastDue: number;
  /** Monthly income of active subscriptions at list price; yearly plans count one twelfth. */
  monthlyCents: number;
}

export function summarizeSubscriptions(rows: readonly SubscriptionSummaryRow[]): SubscriptionSummary {
  const total = (status: string) => rows.filter((row) => row.status === status).length;
  const monthly = rows.reduce((sum, { status, planId, cycle }) => {
    if (status !== "active" || !isPlanId(planId) || !isBillingCycle(cycle)) return sum;
    return sum + planPriceCents(PLANS[planId], cycle) / (cycle === "year" ? 12 : 1);
  }, 0);
  return {
    active: total("active"),
    trialing: total("trialing"),
    pastDue: total("past_due"),
    monthlyCents: Math.round(monthly),
  };
}
