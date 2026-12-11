import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import {
  AVAILABLE_PLANS,
  cycleLabel,
  planPriceCents,
  type BillingCycle,
  type PlanDefinition,
} from "./plans";

/** Dark order summary for the hosted checkout. */
export function CheckoutSummary({
  plan,
  cycle,
  trialEndsAt,
  addsTax,
}: {
  plan: PlanDefinition;
  cycle: BillingCycle;
  /** Null when the free trial has already been used. */
  trialEndsAt: string | null;
  /** Stripe Tax adds VAT or IGIC on top of the price. */
  addsTax: boolean;
}) {
  const price = planPriceCents(plan, cycle);
  const periodNoun = cycle === "year" ? "Suscripción anual" : "Suscripción mensual";

  return (
    <aside className="flex flex-[0_1_360px] flex-col gap-3.5 rounded bg-chrome p-6 text-chrome-ink">
      <span className="text-xs font-semibold tracking-[0.08em] text-brand">TU PLAN</span>
      <div className="flex items-baseline justify-between gap-3">
        <strong className="font-display text-[26px] font-bold">
          {plan.name} · {cycleLabel(cycle)}
        </strong>
      </div>
      <nav aria-label="Cambiar de plan" className="flex flex-wrap gap-x-3 gap-y-1.5 text-[13px]">
        {AVAILABLE_PLANS.filter(({ id }) => id !== plan.id).map(({ id, name }) => (
          <Link key={id} href={`/checkout?plan=${id}&cycle=${cycle}`} className="text-brand">
            Cambiar a {name}
          </Link>
        ))}
        {plan.yearlyCents !== null ? (
          <Link
            href={`/checkout?plan=${plan.id}&cycle=${cycle === "year" ? "month" : "year"}`}
            className="text-brand"
          >
            Pagar {cycle === "year" ? "cada mes" : "cada año"}
          </Link>
        ) : null}
      </nav>
      <ul className="m-0 list-disc space-y-0.5 pl-[18px] text-sm leading-relaxed text-chrome-soft">
        {plan.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <div className="h-px bg-chrome-border" />
      <div className="flex justify-between text-sm">
        <span>{periodNoun}</span>
        <span>{formatEUR(price)}</span>
      </div>
      {addsTax ? (
        <div className="flex justify-between text-sm text-chrome-soft">
          <span>Impuestos según tu región</span>
          <span>Se calculan en el pago</span>
        </div>
      ) : null}
      <div className="flex items-baseline justify-between border-t border-chrome-border pt-2.5">
        <span className="text-sm">{trialEndsAt ? "Hoy (prueba)" : addsTax ? "Hoy, más impuestos" : "Hoy"}</span>
        <strong className="font-display text-[30px] font-bold">{formatEUR(trialEndsAt ? 0 : price)}</strong>
      </div>
      <p className="m-0 text-xs leading-relaxed text-chrome-muted">
        {trialEndsAt ? `Prueba gratis hasta el ${formatDate(trialEndsAt)}. Después se` : "Se"} cobrará{" "}
        {formatEUR(price)}{" "}
        {cycle === "year" ? "al año" : "al mes"}
        {addsTax ? " más impuestos" : ""}. Puedes cancelar cuando quieras.
      </p>
    </aside>
  );
}
