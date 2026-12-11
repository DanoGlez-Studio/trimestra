import { isBillingCycle, isPlanId, planPriceCents, PLANS } from "@/components/billing/plans";
import { discountedCents, hasDiscount, type StoredDiscount } from "@/lib/billing/discounts";

export interface SubscriptionSummaryRow extends StoredDiscount {
  status: string | null;
  planId: string | null;
  cycle: string | null;
}

export interface SubscriptionSummary {
  active: number;
  trialing: number;
  pastDue: number;
  /**
   * Monthly income of active subscriptions with their lasting discounts; yearly
   * plans count one twelfth. Discounts on a single charge are not counted.
   */
  monthlyCents: number;
}

export function summarizeSubscriptions(rows: readonly SubscriptionSummaryRow[], now: Date): SubscriptionSummary {
  const total = (status: string) => rows.filter((row) => row.status === status).length;
  const monthly = rows.reduce((sum, row) => {
    const { status, planId, cycle } = row;
    if (status !== "active" || !isPlanId(planId) || !isBillingCycle(cycle)) return sum;
    const price = planPriceCents(PLANS[planId], cycle);
    const lasting = row.discountDuration !== "once" && hasDiscount(row, now);
    const charged = lasting
      ? discountedCents(price, { percentOff: row.discountPercent, amountOffCents: row.discountCents })
      : price;
    return sum + charged / (cycle === "year" ? 12 : 1);
  }, 0);
  return {
    active: total("active"),
    trialing: total("trialing"),
    pastDue: total("past_due"),
    monthlyCents: Math.round(monthly),
  };
}
