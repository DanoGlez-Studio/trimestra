import "server-only";
import type Stripe from "stripe";
import { PLAN_IDS } from "@/components/billing/plans";
import { normalizePromoCode, PROMO_CODE_PATTERN, toPromoCode, type Discount, type PromoCode } from "./discounts";
import { getStripe } from "./stripe";
import { productId, STRIPE_APP } from "./subscription";

/**
 * Discounts in Stripe. The account is shared with other products, so every
 * coupon only applies to our plans and carries our mark, and codes without it
 * are ignored.
 */
const EXPAND_COUPON = "promotion.coupon";

export async function createCoupon(discount: Discount, name: string, maxUses?: number): Promise<string> {
  const coupon = await getStripe().coupons.create({
    // Printed on the customer's invoice.
    name,
    ...(discount.percentOff !== null
      ? { percent_off: discount.percentOff }
      : { amount_off: discount.amountOffCents!, currency: "eur" }),
    duration: discount.duration,
    ...(discount.duration === "repeating" ? { duration_in_months: discount.months! } : {}),
    ...(maxUses ? { max_redemptions: maxUses } : {}),
    applies_to: { products: PLAN_IDS.map(productId) },
    metadata: { app: STRIPE_APP },
  });
  return coupon.id;
}

/** Uses a new coupon, and deletes it again if that fails. */
export async function withCoupon<T>(coupon: string, apply: (coupon: string) => Promise<T>): Promise<T> {
  try {
    return await apply(coupon);
  } catch (error) {
    await getStripe()
      .coupons.del(coupon)
      .catch((cleanup) => console.error("[billing] unused coupon", coupon, cleanup));
    throw error;
  }
}

/** Newest first. */
export async function listPromoCodes(): Promise<PromoCode[]> {
  const all = await getStripe()
    .promotionCodes.list({ limit: 100, expand: [`data.${EXPAND_COUPON}`] })
    .autoPagingToArray({ limit: 1000 });
  return all.flatMap((item) => toPromoCode(item, STRIPE_APP) ?? []);
}

/** The code someone typed, whatever its state; null when it does not exist. */
export async function findPromoCode(input: string): Promise<PromoCode | null> {
  const code = normalizePromoCode(input);
  if (!PROMO_CODE_PATTERN.test(code)) return null;
  const { data } = await getStripe().promotionCodes.list({ code, limit: 100, expand: [`data.${EXPAND_COUPON}`] });
  const ours = data.flatMap((item) => toPromoCode(item, STRIPE_APP) ?? []);
  // A word can be reused once its previous code is off: the live one counts.
  return ours.find((promo) => promo.enabled) ?? ours[0] ?? null;
}

/** Whether a code is in use anywhere in the Stripe account, ours or not. */
export async function isPromoCodeTaken(code: string): Promise<boolean> {
  const { data } = await getStripe().promotionCodes.list({ code, active: true, limit: 1 });
  return data.length > 0;
}

export interface NewPromoCode {
  code: string;
  discount: Discount;
  maxUses: number | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  newCustomersOnly: boolean;
}

const toSeconds = (date: Date) => Math.floor(date.getTime() / 1000);

export async function createPromoCode(input: NewPromoCode): Promise<void> {
  const coupon = await createCoupon(input.discount, input.code);
  const metadata: Stripe.MetadataParam = { app: STRIPE_APP };
  if (input.startsAt) metadata.starts_at = toSeconds(input.startsAt);
  if (input.newCustomersOnly) metadata.new_customers_only = "true";
  await withCoupon(coupon, () =>
    getStripe().promotionCodes.create({
      code: input.code,
      promotion: { type: "coupon", coupon },
      ...(input.maxUses ? { max_redemptions: input.maxUses } : {}),
      ...(input.expiresAt ? { expires_at: toSeconds(input.expiresAt) } : {}),
      metadata,
    }),
  );
}

/** Switches a code on or off. Discounts already given are kept. Returns false when the code is not ours. */
export async function setPromoCodeEnabled(id: string, enabled: boolean): Promise<boolean> {
  const stripe = getStripe();
  const current = await stripe.promotionCodes.retrieve(id, { expand: [EXPAND_COUPON] });
  if (!toPromoCode(current, STRIPE_APP)) return false;
  await stripe.promotionCodes.update(id, { active: enabled });
  return true;
}
