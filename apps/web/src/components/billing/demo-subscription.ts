import { addDays, formatDate } from "@trimestra/core";
import { PLANS, type BillingCycle } from "./plans";
import type { SubscriptionStatus, SubscriptionView } from "./subscription-view";

export function isSubscriptionStatus(value: string | undefined | null): value is SubscriptionStatus {
  return value === "trial" || value === "active" || value === "past_due";
}

/** Fictitious hosted subscription for the demo screens. */
export function getDemoSubscription(today: string, status: SubscriptionStatus = "trial"): SubscriptionView {
  const plan = PLANS.pro;
  const cycle: BillingCycle = "year";
  const trialEndsAt = addDays(today, 9);
  const periodEnd = addDays(today, 365);

  return {
    planId: plan.id,
    cycle,
    status,
    cancelAtPeriodEnd: false,
    periodEnd,
    trialEndsAt,
    discount: null,
    usage: { seatsUsed: 2, storageUsedGb: 3.2, storageLimitGb: 20 },
    paymentMethod: "Tarjeta terminada en 4242 · caduca 08/29",
    invoices: [
      {
        id: "sub-inv-1",
        number: "TR-2026-000123",
        concept: `Pro anual · ${formatDate(periodEnd)}`,
        totalCents: 12840,
        date: periodEnd,
        pdfUrl: null,
      },
      {
        id: "sub-inv-2",
        number: "TR-2026-000045",
        concept: "Autónomo mensual · 22/11/2026",
        totalCents: 642,
        date: "2026-11-22",
        pdfUrl: null,
      },
      {
        id: "sub-inv-3",
        number: "TR-2026-000031",
        concept: "Autónomo mensual · 22/10/2026",
        totalCents: 642,
        date: "2026-10-22",
        pdfUrl: null,
      },
    ],
  };
}
