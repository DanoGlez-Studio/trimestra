/**
 * Pure rules of discounts and discount codes. No database or network here, so
 * it can be unit tested and used from the browser.
 *
 * Stripe stores both: a coupon says how much and for how long, and a promotion
 * code is the word people type to get it. Stripe does not know two of our
 * limits, so they are checked here: a start date and one use per account.
 */
import { addDays, formatDate, formatEUR, percentOf, type Cents } from "@trimestra/core";
import type Stripe from "stripe";
import { pricePeriodLabel, type BillingCycle } from "@/components/billing/plans";

export type DiscountDuration = "once" | "repeating" | "forever";

export interface Discount {
  /** Either a percentage or a fixed amount; the other one is null. */
  percentOff: number | null;
  amountOffCents: Cents | null;
  duration: DiscountDuration;
  /** Only when `duration` is `repeating`. */
  months: number | null;
}

export interface PromoCode {
  id: string;
  code: string;
  discount: Discount;
  /** Switched on. It may still be unusable: see `promoCodeStatus`. */
  enabled: boolean;
  startsAt: Date | null;
  /** First instant when it no longer works. */
  expiresAt: Date | null;
  maxUses: number | null;
  uses: number;
  newCustomersOnly: boolean;
  createdAt: Date;
}

export type PromoCodeStatus = "active" | "scheduled" | "expired" | "exhausted" | "disabled";

const toDate = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000) : null);

export function toDiscount(coupon: Stripe.Coupon): Discount {
  return {
    percentOff: coupon.percent_off,
    amountOffCents: coupon.amount_off,
    duration: coupon.duration as DiscountDuration,
    months: coupon.duration_in_months,
  };
}

/** Our view of a Stripe promotion code, or null when it belongs to another product of the account. */
export function toPromoCode(promotionCode: Stripe.PromotionCode, app: string): PromoCode | null {
  const { coupon } = promotionCode.promotion;
  const metadata = promotionCode.metadata ?? {};
  if (metadata.app !== app || !coupon || typeof coupon === "string") return null;
  return {
    id: promotionCode.id,
    code: promotionCode.code,
    discount: toDiscount(coupon),
    enabled: promotionCode.active,
    startsAt: toDate(Number(metadata.starts_at)),
    expiresAt: toDate(promotionCode.expires_at),
    maxUses: promotionCode.max_redemptions,
    uses: promotionCode.times_redeemed,
    newCustomersOnly: metadata.new_customers_only === "true",
    createdAt: new Date(promotionCode.created * 1000),
  };
}

export function promoCodeStatus(promo: PromoCode, now: Date): PromoCodeStatus {
  // Stripe also switches off codes that expire or run out: say why first.
  if (promo.maxUses !== null && promo.uses >= promo.maxUses) return "exhausted";
  if (promo.expiresAt && promo.expiresAt <= now) return "expired";
  if (!promo.enabled) return "disabled";
  if (promo.startsAt && promo.startsAt > now) return "scheduled";
  return "active";
}

/** What we know about the account that wants to use a code. */
export interface PromoCodeHistory {
  /** It has had a subscription before, even if it was only the trial. */
  hadSubscription: boolean;
  usedPromoCodeIds: readonly string[];
}

/** Why this account cannot use the code, in words for the customer; null when it can. */
export function promoCodeProblem(promo: PromoCode | null, history: PromoCodeHistory, now: Date): string | null {
  const status = promo && promoCodeStatus(promo, now);
  if (!promo || status === "disabled") return "Ese código no es válido.";
  if (status === "scheduled") return "Ese código todavía no se puede usar.";
  if (status === "expired") return "Ese código ha caducado.";
  if (status === "exhausted") return "Ese código ya ha alcanzado su límite de usos.";
  if (history.usedPromoCodeIds.includes(promo.id)) return "Ya has usado ese código.";
  if (promo.newCustomersOnly && history.hadSubscription) return "Ese código es solo para la primera suscripción.";
  return null;
}

/** Codes are stored and compared in capitals. */
export const normalizePromoCode = (code: string) => code.trim().toUpperCase();
export const PROMO_CODE_PATTERN = /^[A-Z0-9-]{3,40}$/;

export function discountedCents(price: Cents, discount: Pick<Discount, "percentOff" | "amountOffCents">): Cents {
  const off = discount.percentOff !== null ? percentOf(price, discount.percentOff) : (discount.amountOffCents ?? 0);
  return Math.max(0, price - off);
}

/** "20 %" or "3,00 €". */
export function discountAmountLabel({ percentOff, amountOffCents }: Pick<Discount, "percentOff" | "amountOffCents">) {
  return percentOff !== null ? `${percentOff.toLocaleString("es-ES")} %` : formatEUR(amountOffCents ?? 0);
}

export function discountDurationLabel({ duration, months }: Pick<Discount, "duration" | "months">): string {
  if (duration === "forever") return "en todos los cobros";
  if (duration === "once" || !months) return "en un solo cobro";
  return months === 1 ? "en los cobros del primer mes" : `en los cobros de ${months} meses`;
}

/** "20 % en los cobros de 3 meses". */
export const discountLabel = (discount: Discount) =>
  `${discountAmountLabel(discount)} ${discountDurationLabel(discount)}`;

const madridHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" });

/** The columns of a subscription that hold its discount. */
export interface StoredDiscount {
  discountPercent: number | null;
  discountCents: number | null;
  discountDuration: DiscountDuration | null;
  discountEndsAt: Date | null;
}

/** Whether a subscription has a discount now. Nothing tells us when one that lasts some months ends. */
export function hasDiscount(row: StoredDiscount, now: Date): boolean {
  return row.discountDuration !== null && (!row.discountEndsAt || row.discountEndsAt > now);
}

const dayInSpain = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" });

/** "20 % hasta el 12/03/2027"; null when there is no discount now. */
export function currentDiscountLabel(row: StoredDiscount, now: Date): string | null {
  if (!hasDiscount(row, now)) return null;
  const amount = discountAmountLabel({ percentOff: row.discountPercent, amountOffCents: row.discountCents });
  if (row.discountEndsAt) return `${amount} hasta el ${formatDate(dayInSpain.format(row.discountEndsAt))}`;
  return `${amount} ${row.discountDuration === "once" ? "en el próximo cobro" : "en todos los cobros"}`;
}

/** What will be charged, for the order summary: "3,00 € en el primer cobro y 6,00 € al mes después". */
export function chargesLabel(price: Cents, cycle: BillingCycle, discount: Discount | null): string {
  const regular = `${formatEUR(price)} ${pricePeriodLabel(cycle)}`;
  if (!discount) return regular;
  const reduced = formatEUR(discountedCents(price, discount));
  if (discount.duration === "forever") return `${reduced} ${pricePeriodLabel(cycle)}`;
  const months = discount.duration === "repeating" ? (discount.months ?? 1) : 1;
  // A yearly plan is charged once in the first twelve months.
  if (discount.duration === "once" || months <= (cycle === "year" ? 12 : 1)) {
    return `${reduced} en el primer cobro y ${regular} después`;
  }
  return `${reduced} en cada cobro durante ${months} meses y ${regular} después`;
}

/** Midnight in Spain at the start of an ISO date. */
export function startOfDayInSpain(iso: string): Date {
  // Spain is one or two hours ahead of UTC, so midnight is at 22:00 or 23:00 UTC of the day before.
  const summer = new Date(Date.parse(`${iso}T00:00:00Z`) - 2 * 3_600_000);
  return madridHour.format(summer) === "00" ? summer : new Date(summer.getTime() + 3_600_000);
}

/** The instant when an ISO date is over in Spain: a code that ends that day still works during it. */
export const endOfDayInSpain = (iso: string) => startOfDayInSpain(addDays(iso, 1));

/** The last ISO date in Spain before an instant given by `endOfDayInSpain`. */
export const lastDayInSpain = (end: Date) => dayInSpain.format(new Date(end.getTime() - 1));
