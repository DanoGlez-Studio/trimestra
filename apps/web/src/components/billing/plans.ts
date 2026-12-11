import type { Cents } from "@trimestra/core";

export type PlanId = "autonomo" | "pro" | "gestoria";
export const BILLING_CYCLES = ["month", "year"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export interface PlanDefinition {
  id: PlanId;
  name: string;
  /** Monthly price in cents, before taxes. */
  monthlyCents: Cents;
  /** Yearly price in cents, before taxes. `null` when the plan is monthly-only. */
  yearlyCents: Cents | null;
  features: string[];
  /**
   * Whether it can be bought. Pro and Gestoría wait until they offer something
   * Autónomo does not: turn one on only when its features work, then run
   * `stripe:setup` so the customer portal offers it too.
   */
  available: boolean;
  /** Soft seat limit shown in the subscription panel. */
  seats: number;
}

export const TRIAL_DAYS = 14;

/** Hosted plans (prices without taxes). */
export const PLANS: Record<PlanId, PlanDefinition> = {
  autonomo: {
    id: "autonomo",
    name: "Autónomo",
    monthlyCents: 600,
    yearlyCents: 6000,
    seats: 1,
    available: true,
    features: ["Facturas y presupuestos en PDF", "Clientes y gastos", "Estimación de impuestos trimestrales", "Importación desde Excel"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    monthlyCents: 1200,
    yearlyCents: 12000,
    seats: 3,
    available: true,
    features: [
      "Todo lo del plan Autónomo",
      "Portal para tus clientes, donde aceptan presupuestos",
      "Gastos desde la foto del ticket",
      "Facturas recurrentes y recordatorios de cobro",
      "Acceso para tu gestoría (3 personas)",
      "Facturas y presupuestos con tu diseño",
    ],
  },
  gestoria: {
    id: "gestoria",
    name: "Gestoría",
    monthlyCents: 2900,
    yearlyCents: null,
    seats: 10,
    available: false,
    features: ["Hasta 10 usuarios", "Acceso para tu gestoría", "Prioridad de soporte"],
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** Plans whose PDFs can be customised (Ajustes → Diseño de documentos). */
export function planHasTemplates(planId: PlanId | null | undefined): boolean {
  return planId === "pro" || planId === "gestoria";
}

/** Plans with the Pro features: client portal, recurring invoices, reminders, receipts and other people. */
export function planHasPro(planId: PlanId | null | undefined): boolean {
  return planId === "pro" || planId === "gestoria";
}

/** Plans on sale right now. */
export const AVAILABLE_PLANS = Object.values(PLANS).filter((plan) => plan.available);

export function isPlanId(value: string | undefined | null): value is PlanId {
  return value === "autonomo" || value === "pro" || value === "gestoria";
}

export function isBillingCycle(value: string | undefined | null): value is BillingCycle {
  return value === "month" || value === "year";
}

/** Resolves plan + cycle from URL params. Plans not on sale fall back to the first one that is. */
export function resolveCheckoutSelection(
  planParam: string | undefined,
  cycleParam: string | undefined,
): { plan: PlanDefinition; cycle: BillingCycle } {
  const requested = isPlanId(planParam) ? PLANS[planParam] : null;
  const plan = requested?.available ? requested : AVAILABLE_PLANS[0];
  let cycle: BillingCycle = isBillingCycle(cycleParam) ? cycleParam : "year";
  if (cycle === "year" && plan.yearlyCents === null) {
    cycle = "month";
  }
  return { plan, cycle };
}

export function planPriceCents(plan: PlanDefinition, cycle: BillingCycle): Cents {
  if (cycle === "year" && plan.yearlyCents !== null) return plan.yearlyCents;
  return plan.monthlyCents;
}

/** What a year costs less when paid at once; 0 for monthly-only plans. */
export function yearlySavingsCents(plan: PlanDefinition): Cents {
  return plan.yearlyCents === null ? 0 : plan.monthlyCents * 12 - plan.yearlyCents;
}

/** Checkout page with a plan, a cycle and, optionally, a discount code. */
export function checkoutHref(planId: PlanId, cycle: BillingCycle, promoCode?: string | null): string {
  return `/checkout?${new URLSearchParams({ plan: planId, cycle, ...(promoCode ? { codigo: promoCode } : {}) })}`;
}

export function cycleLabel(cycle: BillingCycle): string {
  return cycle === "year" ? "anual" : "mensual";
}

export function pricePeriodLabel(cycle: BillingCycle): string {
  return cycle === "year" ? "al año" : "al mes";
}
