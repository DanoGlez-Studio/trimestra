import type { Cents } from "@trimestra/core";
import { formatEUR } from "@trimestra/core";
import { PLANS, type BillingCycle, type PlanId } from "./plans";

/** `ended`: canceled, unpaid or any other state without access. */
export type SubscriptionStatus = "trial" | "active" | "past_due" | "ended";

export interface SubscriptionInvoiceRow {
  id: string;
  number: string;
  concept: string;
  totalCents: Cents;
  date: string;
  /** PDF hosted by Stripe; null in the demo. */
  pdfUrl: string | null;
}

/** What the “Plan y facturación” screen shows, for the demo and for real subscriptions. */
export interface SubscriptionView {
  planId: PlanId;
  cycle: BillingCycle;
  status: SubscriptionStatus;
  /** The subscription stops at `periodEnd` instead of renewing. */
  cancelAtPeriodEnd: boolean;
  /** ISO date when the current period ends / renews. */
  periodEnd: string;
  /** ISO date when the trial ends (only meaningful while status is trial). */
  trialEndsAt: string;
  /** E.g. "20 % hasta el 12/03/2027"; null when there is no discount. */
  discount: string | null;
  /** Usage bars; null when it is not measured. */
  usage: { seatsUsed: number; storageUsedGb: number; storageLimitGb: number } | null;
  /** E.g. "Tarjeta terminada en 4242 · caduca 08/29"; null when unknown. */
  paymentMethod: string | null;
  /** Null when they could not be loaded. */
  invoices: SubscriptionInvoiceRow[] | null;
}

export function daysUntil(fromIso: string, toIso: string): number {
  const from = Date.UTC(
    Number(fromIso.slice(0, 4)),
    Number(fromIso.slice(5, 7)) - 1,
    Number(fromIso.slice(8, 10)),
  );
  const to = Date.UTC(
    Number(toIso.slice(0, 4)),
    Number(toIso.slice(5, 7)) - 1,
    Number(toIso.slice(8, 10)),
  );
  return Math.max(0, Math.round((to - from) / 86_400_000));
}

export function subscriptionPriceLabel(planId: PlanId, cycle: BillingCycle): string {
  const plan = PLANS[planId];
  const cents = cycle === "year" && plan.yearlyCents !== null ? plan.yearlyCents : plan.monthlyCents;
  const period = cycle === "year" && plan.yearlyCents !== null ? "al año" : "al mes";
  return `${formatEUR(cents)} ${period}`;
}
