import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import type { CheckoutCode } from "@/lib/billing/checkout-code";
import { chargesLabel, discountedCents, discountLabel } from "@/lib/billing/discounts";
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
  code,
  canUseCode,
}: {
  plan: PlanDefinition;
  cycle: BillingCycle;
  /** Null when the free trial has already been used. */
  trialEndsAt: string | null;
  /** Stripe Tax adds VAT or IGIC on top of the price. */
  addsTax: boolean;
  /** The discount code in the URL, already checked. */
  code: CheckoutCode | null;
  /** False in the demo, where nothing is charged. */
  canUseCode: boolean;
}) {
  const price = planPriceCents(plan, cycle);
  const promo = code?.promo ?? null;
  const firstPrice = promo ? discountedCents(price, promo.discount) : price;
  const href = (planId: string, planCycle: BillingCycle) =>
    `/checkout?${new URLSearchParams({ plan: planId, cycle: planCycle, ...(promo ? { codigo: promo.code } : {}) })}`;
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
          <Link key={id} href={href(id, cycle)} className="text-brand">
            Cambiar a {name}
          </Link>
        ))}
        {plan.yearlyCents !== null ? (
          <Link
            href={href(plan.id, cycle === "year" ? "month" : "year")}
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
      {promo ? (
        <div className="flex justify-between gap-3 text-sm">
          <span>
            Código {promo.code}
            <span className="block text-[13px] text-chrome-muted">{discountLabel(promo.discount)}</span>
          </span>
          <span className="whitespace-nowrap">−{formatEUR(price - firstPrice)}</span>
        </div>
      ) : null}
      {addsTax ? (
        <div className="flex justify-between text-sm text-chrome-soft">
          <span>Impuestos según tu región</span>
          <span>Se calculan en el pago</span>
        </div>
      ) : null}
      <div className="flex items-baseline justify-between border-t border-chrome-border pt-2.5">
        <span className="text-sm">{trialEndsAt ? "Hoy (prueba)" : addsTax ? "Hoy, más impuestos" : "Hoy"}</span>
        <strong className="font-display text-[30px] font-bold">{formatEUR(trialEndsAt ? 0 : firstPrice)}</strong>
      </div>
      <p className="m-0 text-xs leading-relaxed text-chrome-muted">
        {trialEndsAt ? `Prueba gratis hasta el ${formatDate(trialEndsAt)}. Después se` : "Se"} cobrará{" "}
        {chargesLabel(price, cycle, promo?.discount ?? null)}
        {addsTax ? " más impuestos" : ""}. Puedes cancelar cuando quieras.
      </p>
      {canUseCode ? <CodeForm planId={plan.id} cycle={cycle} code={code} /> : null}
    </aside>
  );
}

/** Reloads this page with the code in the URL, so it works without JavaScript too. */
function CodeForm({ planId, cycle, code }: { planId: string; cycle: BillingCycle; code: CheckoutCode | null }) {
  if (code?.promo) {
    return (
      <Link href={`/checkout?plan=${planId}&cycle=${cycle}`} className="text-[13px] text-brand">
        Quitar el código
      </Link>
    );
  }
  return (
    <form action="/checkout" className="flex flex-col gap-1.5 border-t border-chrome-border pt-3.5">
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="cycle" value={cycle} />
      <label htmlFor="checkout-code" className="text-[13px] text-chrome-soft">
        ¿Tienes un código de descuento?
      </label>
      <div className="flex gap-2">
        <input
          id="checkout-code"
          name="codigo"
          required
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          defaultValue={code?.input}
          aria-invalid={code?.problem ? true : undefined}
          aria-describedby={code?.problem ? "checkout-code-error" : undefined}
          className="min-h-11 min-w-0 flex-1 rounded border border-chrome-border bg-transparent px-3 text-sm uppercase text-chrome-ink"
        />
        <button type="submit" className="min-h-11 rounded border border-chrome-border px-4 text-sm font-semibold">
          Aplicar
        </button>
      </div>
      {code?.problem ? (
        <p id="checkout-code-error" role="alert" className="m-0 text-[13px] text-chrome-ink">
          {code.problem}
        </p>
      ) : null}
    </form>
  );
}
