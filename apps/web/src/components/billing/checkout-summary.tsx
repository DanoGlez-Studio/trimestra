import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import {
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
}: {
  plan: PlanDefinition;
  cycle: BillingCycle;
  trialEndsAt: string;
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
        <Link href="/precios" className="shrink-0 text-[13px] text-link">
          Cambiar
        </Link>
      </div>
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
      <div className="flex justify-between text-sm text-chrome-soft">
        <span>Impuestos según tu región</span>
        <span>Se calculan en el pago</span>
      </div>
      <div className="flex items-baseline justify-between border-t border-chrome-border pt-2.5">
        <span className="text-sm">Hoy (prueba)</span>
        <strong className="font-display text-[30px] font-bold">{formatEUR(0)}</strong>
      </div>
      <p className="m-0 text-xs leading-relaxed text-chrome-muted">
        Prueba gratis hasta el {formatDate(trialEndsAt)}. Después se cobrará {formatEUR(price)}{" "}
        {cycle === "year" ? "al año" : "al mes"} más impuestos. Puedes cancelar cuando quieras.
      </p>
    </aside>
  );
}
