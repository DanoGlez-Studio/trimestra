"use server";

import { addDays, formatDate } from "@trimestra/core";
import { and, eq } from "drizzle-orm";
import type Stripe from "stripe";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin/access";
import { discountAmountLabel, endOfDayInSpain, startOfDayInSpain, type Discount } from "@/lib/billing/discounts";
import {
  createCoupon,
  createPromoCode,
  isPromoCodeTaken,
  setPromoCodeEnabled,
  withCoupon,
} from "@/lib/billing/promo-codes";
import { getStripe, isBillingEnabled } from "@/lib/billing/stripe";
import { isEnded, toSubscriptionFields } from "@/lib/billing/subscription";
import { syncCustomer } from "@/lib/billing/sync";
import { getToday } from "@/lib/data";
import { ActionError, fieldErrorsOf, runAction, type ActionResult } from "./common";
import { discountInput, promoCodeInput, type DiscountInput, type PromoCodeInput } from "./schemas";

/**
 * Changes that the people who run the hosted edition make to somebody else's
 * subscription. Every action starts with `requireAdmin()`: a server action can
 * be called by anyone, whether or not they can see its button.
 */
async function requireBillingAdmin(): Promise<void> {
  await requireAdmin();
  if (!isBillingEnabled()) throw new ActionError("Los cobros no están activados en esta instalación.");
}

const INVALID = { ok: false, error: "Revisa los campos marcados." } as const;

/** The live subscription of a person, read from Stripe and not from our copy. */
async function getLiveSubscription(userId: string): Promise<Stripe.Subscription> {
  const [row] = await db
    .select({ id: schema.subscriptions.stripeSubscriptionId })
    .from(schema.subscriptions)
    .innerJoin(schema.workspaceMembers, eq(schema.workspaceMembers.workspaceId, schema.subscriptions.workspaceId))
    .where(and(eq(schema.workspaceMembers.userId, userId), eq(schema.workspaceMembers.role, "owner")))
    .limit(1);
  const subscription = row?.id ? await getStripe().subscriptions.retrieve(row.id, { expand: ["discounts.source.coupon"] }) : null;
  if (!subscription || !toSubscriptionFields(subscription) || isEnded(subscription.status)) {
    throw new ActionError("Esta persona no tiene una suscripción en marcha.");
  }
  return subscription;
}

/** Changes a subscription in Stripe and copies the result right away, without waiting for the webhook. */
async function changeSubscription(
  userId: string,
  change: (subscription: Stripe.Subscription) => Promise<unknown>,
): Promise<ActionResult> {
  return runAction(async () => {
    await requireBillingAdmin();
    const subscription = await getLiveSubscription(userId);
    await change(subscription);
    const { customer } = subscription;
    try {
      await syncCustomer(typeof customer === "string" ? customer : customer.id);
    } catch (error) {
      // The change is done: saying it failed would invite to repeat it. The webhook will copy it.
      console.error("[billing] admin sync", error);
    }
    return undefined;
  });
}

/**
 * `period_end`: keeps what is already paid and does not renew. `now`: loses
 * access at once. Neither refunds anything.
 */
export async function adminCancelSubscription(userId: string, when: "period_end" | "now"): Promise<ActionResult> {
  return changeSubscription(userId, ({ id }) => {
    if (when === "now") return getStripe().subscriptions.cancel(id);
    if (when === "period_end") return getStripe().subscriptions.update(id, { cancel_at_period_end: true });
    throw new ActionError("Opción no válida.");
  });
}

/** Undoes a cancellation that has not taken effect yet. */
export async function adminResumeSubscription(userId: string): Promise<ActionResult> {
  return changeSubscription(userId, (subscription) =>
    getStripe().subscriptions.update(
      subscription.id,
      // The customer portal may have scheduled the end in either form.
      subscription.cancel_at_period_end ? { cancel_at_period_end: false } : { cancel_at: "" },
    ),
  );
}

const MAX_TRIAL_DAYS = 365;

/** Moves the end of a running trial to the end of `lastDay`. The first charge moves with it. */
export async function adminExtendTrial(userId: string, lastDay: string): Promise<ActionResult> {
  return changeSubscription(userId, async (subscription) => {
    if (subscription.status !== "trialing") throw new ActionError("Esta suscripción ya no está en prueba.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastDay) || Number.isNaN(Date.parse(lastDay))) {
      throw new ActionError("Elige una fecha válida.");
    }
    const limit = addDays(getToday(), MAX_TRIAL_DAYS);
    if (lastDay > limit) throw new ActionError(`Como máximo, hasta el ${formatDate(limit)}.`);
    // One second before midnight, so every screen shows the chosen day.
    const trialEnd = endOfDayInSpain(lastDay).getTime() / 1000 - 1;
    if (trialEnd <= (subscription.trial_end ?? 0)) throw new ActionError("Elige un día posterior al final actual de la prueba.");
    await getStripe().subscriptions.update(subscription.id, { trial_end: trialEnd, proration_behavior: "none" });
  });
}

function toDiscount(input: DiscountInput): Discount {
  return {
    percentOff: input.kind === "percent" ? input.value : null,
    amountOffCents: input.kind === "amount" ? input.value : null,
    duration: input.duration,
    months: input.duration === "repeating" ? input.months : null,
  };
}

/** Gives this subscription its own discount, replacing the one it had. */
export async function adminApplyDiscount(userId: string, input: DiscountInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = discountInput.safeParse(input);
  if (!parsed.success) return { ...INVALID, fieldErrors: fieldErrorsOf(parsed.error) };
  const discount = toDiscount(parsed.data);
  return changeSubscription(userId, async ({ id }) => {
    const coupon = await createCoupon(discount, `Descuento ${discountAmountLabel(discount)}`, 1);
    await withCoupon(coupon, () =>
      getStripe().subscriptions.update(id, { discounts: [{ coupon }], proration_behavior: "none" }),
    );
  });
}

export async function adminRemoveDiscount(userId: string): Promise<ActionResult> {
  return changeSubscription(userId, ({ id }) =>
    getStripe().subscriptions.update(id, { discounts: "", proration_behavior: "none" }),
  );
}

export async function adminCreatePromoCode(input: PromoCodeInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = promoCodeInput.safeParse(input);
  if (!parsed.success) return { ...INVALID, fieldErrors: fieldErrorsOf(parsed.error) };
  const { code, maxUses, startsOn, endsOn, newCustomersOnly } = parsed.data;
  if (endsOn && endsOn < getToday()) return { ...INVALID, fieldErrors: { endsOn: "Esa fecha ya ha pasado." } };

  return runAction(async () => {
    await requireBillingAdmin();
    if (await isPromoCodeTaken(code)) throw new ActionError("Ya hay un código activo con ese nombre. Elige otro.");
    await createPromoCode({
      code,
      discount: toDiscount(parsed.data),
      maxUses,
      startsAt: startsOn ? startOfDayInSpain(startsOn) : null,
      expiresAt: endsOn ? endOfDayInSpain(endsOn) : null,
      newCustomersOnly,
    });
    return undefined;
  });
}

export async function adminSetPromoCodeEnabled(id: string, enabled: boolean): Promise<ActionResult> {
  return runAction(async () => {
    await requireBillingAdmin();
    if (!(await setPromoCodeEnabled(id, enabled))) throw new ActionError("No encontramos ese código.");
    return undefined;
  });
}
