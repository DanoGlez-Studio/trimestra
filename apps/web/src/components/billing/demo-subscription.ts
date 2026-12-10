import { addDays, formatDate, formatEUR, type Cents } from "@trimestra/core";
import { PLANS, type BillingCycle, type PlanId } from "./plans";

export type SubscriptionStatus = "trial" | "active" | "past_due";

export interface SubscriptionInvoiceRow {
  id: string;
  number: string;
  concept: string;
  totalCents: Cents;
  date: string;
}

export interface DemoSubscription {
  planId: PlanId;
  cycle: BillingCycle;
  status: SubscriptionStatus;
  /** ISO date when the current period ends / renews. */
  periodEnd: string;
  /** ISO date when the trial ends (only meaningful while status is trial). */
  trialEndsAt: string;
  seatsUsed: number;
  storageUsedGb: number;
  storageLimitGb: number;
  paymentMethod: {
    brand: string;
    last4: string;
    expMonth: string;
    expYear: string;
  };
  invoices: SubscriptionInvoiceRow[];
}

export function isSubscriptionStatus(value: string | undefined | null): value is SubscriptionStatus {
  return value === "trial" || value === "active" || value === "past_due";
}

/** Fictitious hosted subscription for the demo screens. */
export function getDemoSubscription(today: string, status: SubscriptionStatus = "trial"): DemoSubscription {
  const plan = PLANS.pro;
  const cycle: BillingCycle = "year";
  const trialEndsAt = addDays(today, 9);
  const periodEnd = addDays(today, 365);

  return {
    planId: plan.id,
    cycle,
    status,
    periodEnd,
    trialEndsAt,
    seatsUsed: 2,
    storageUsedGb: 3.2,
    storageLimitGb: 20,
    paymentMethod: {
      brand: "Tarjeta",
      last4: "4242",
      expMonth: "08",
      expYear: "29",
    },
    invoices: [
      {
        id: "sub-inv-1",
        number: "TR-2026-000123",
        concept: `Pro anual · ${formatDate(periodEnd)}`,
        totalCents: 12840,
        date: periodEnd,
      },
      {
        id: "sub-inv-2",
        number: "TR-2026-000045",
        concept: "Autónomo mensual · 22/11/2026",
        totalCents: 642,
        date: "2026-11-22",
      },
      {
        id: "sub-inv-3",
        number: "TR-2026-000031",
        concept: "Autónomo mensual · 22/10/2026",
        totalCents: 642,
        date: "2026-10-22",
      },
    ],
  };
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
