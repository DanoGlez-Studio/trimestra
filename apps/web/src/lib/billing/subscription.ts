/**
 * Pure subscription rules: how a Stripe subscription maps to our row and what
 * each status allows. No database or network here, so it can be unit tested.
 */
import type Stripe from "stripe";
import { isBillingCycle, isPlanId, type BillingCycle, type PlanId } from "@/components/billing/plans";

/** Marks the products, prices and portal configuration that belong to this app. */
export const STRIPE_APP = "trimestra";

export function priceLookupKey(planId: PlanId, cycle: BillingCycle): string {
  return `${STRIPE_APP}_${planId}_${cycle}`;
}

/**
 * Statuses that may create and edit data. `past_due` keeps access while Stripe
 * retries the charge; when it gives up, the subscription becomes canceled or
 * unpaid and the workspace turns read-only.
 */
const WRITABLE = new Set(["trialing", "active", "past_due"]);

export function allowsWriting(status: string | null | undefined): boolean {
  return WRITABLE.has(status ?? "");
}

/** Ended for good: a new checkout is needed. Anything else is managed in the portal. */
export function isEnded(status: string | null | undefined): boolean {
  return !status || status === "canceled" || status === "incomplete_expired";
}

export interface SubscriptionFields {
  stripeSubscriptionId: string;
  planId: PlanId;
  cycle: BillingCycle;
  status: string;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}

const toDate = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000) : null);

/** Our view of a Stripe subscription, or null when it is not one of our plans. */
export function toSubscriptionFields(subscription: Stripe.Subscription): SubscriptionFields | null {
  for (const item of subscription.items.data) {
    const { app, plan } = item.price.metadata;
    const cycle = item.price.recurring?.interval;
    if (app !== STRIPE_APP || !isPlanId(plan) || !isBillingCycle(cycle)) continue;
    return {
      stripeSubscriptionId: subscription.id,
      planId: plan,
      cycle,
      status: subscription.status,
      trialEndsAt: toDate(subscription.trial_end),
      currentPeriodEnd: toDate(item.current_period_end),
      // The customer portal may schedule the end with `cancel_at` instead of the flag.
      cancelAtPeriodEnd: subscription.cancel_at_period_end || subscription.cancel_at !== null,
    };
  }
  return null;
}

/** The subscription that counts: one with access, then one not ended, then the newest. */
export function pickSubscription(subscriptions: Stripe.Subscription[]): SubscriptionFields | null {
  const rank = (status: string) => (allowsWriting(status) ? 2 : isEnded(status) ? 0 : 1);
  const [best] = subscriptions
    .flatMap((subscription) => {
      const fields = toSubscriptionFields(subscription);
      return fields ? [{ fields, created: subscription.created }] : [];
    })
    .sort((a, b) => rank(b.fields.status) - rank(a.fields.status) || b.created - a.created);
  return best?.fields ?? null;
}
