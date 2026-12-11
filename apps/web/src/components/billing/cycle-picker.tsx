import { formatEUR } from "@trimestra/core";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  BILLING_CYCLES,
  checkoutHref,
  planPriceCents,
  pricePeriodLabel,
  yearlySavingsCents,
  type BillingCycle,
  type PlanDefinition,
} from "./plans";

const LABELS: Record<BillingCycle, string> = { month: "Mensual", year: "Anual" };

/** Monthly or yearly payment. Links, because the choice lives in the URL; nothing to choose in monthly-only plans. */
export function CyclePicker({
  plan,
  cycle,
  promoCode,
}: {
  plan: PlanDefinition;
  cycle: BillingCycle;
  /** Kept when changing. */
  promoCode: string | null;
}) {
  if (plan.yearlyCents === null) return null;
  const savings = yearlySavingsCents(plan);

  return (
    <Card className="flex flex-col gap-3 p-[22px]">
      <h2 id="cycle-picker" className="m-0 text-base font-semibold text-ink">
        ¿Cómo quieres pagar?
      </h2>
      <nav aria-labelledby="cycle-picker" className="grid grid-cols-2 gap-3">
        {BILLING_CYCLES.map((option) => {
          const selected = option === cycle;
          return (
            <Link
              key={option}
              href={checkoutHref(plan.id, option, promoCode)}
              replace
              scroll={false}
              aria-current={selected ? "true" : undefined}
              className={`flex flex-col gap-1 rounded border px-4 py-3.5 text-ink no-underline ${
                selected ? "border-action ring-1 ring-action" : "border-border-strong hover:border-action"
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span
                  aria-hidden="true"
                  className={`size-4 shrink-0 rounded-full ${
                    selected ? "border-[5px] border-action" : "border border-border-strong"
                  }`}
                />
                {LABELS[option]}
              </span>
              <span className="text-sm text-muted">
                {formatEUR(planPriceCents(plan, option))} {pricePeriodLabel(option)}
              </span>
              {option === "year" && savings > 0 ? (
                <span className="text-[13px] font-medium text-success">Ahorras {formatEUR(savings)}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </Card>
  );
}
