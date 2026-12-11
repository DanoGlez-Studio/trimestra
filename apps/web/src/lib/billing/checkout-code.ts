import "server-only";
import type { SubscriptionRow } from "./access";
import { promoCodeProblem, type PromoCode } from "./discounts";
import { findPromoCode } from "./promo-codes";
import { getStripe } from "./stripe";
import { promoCodeHistory, toSubscriptionFields } from "./subscription";

export interface CheckoutCode {
  /** What the person typed. */
  input: string;
  /** Null when it cannot be used; `problem` says why. */
  promo: PromoCode | null;
  problem: string | null;
}

/** Checks a discount code for the order summary. `startCheckout` checks it again before charging. */
export async function checkCheckoutCode(input: string, row: SubscriptionRow | null): Promise<CheckoutCode> {
  try {
    const [promo, subscriptions] = await Promise.all([
      findPromoCode(input),
      row ? getStripe().subscriptions.list({ customer: row.stripeCustomerId, status: "all", limit: 100 }) : null,
    ]);
    const previous = (subscriptions?.data ?? []).filter((subscription) => toSubscriptionFields(subscription));
    const problem = promoCodeProblem(promo, promoCodeHistory(previous), new Date());
    return { input, promo: problem ? null : promo, problem };
  } catch (error) {
    console.error("[billing] code", error);
    return { input, promo: null, problem: "No hemos podido comprobar el código. Inténtalo de nuevo en unos minutos." };
  }
}
