import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { allowsWriting, isEnded, pickSubscription, promoCodeHistory, toSubscriptionFields } from "./subscription";

function subscription(overrides: Record<string, unknown> = {}, price: Record<string, unknown> = {}) {
  return {
    id: "sub_1",
    status: "active",
    created: 100,
    trial_end: null,
    cancel_at: null,
    cancel_at_period_end: false,
    discounts: [],
    metadata: {},
    items: {
      data: [
        {
          current_period_end: 1_800_000_000,
          price: { metadata: { app: "trimestra", plan: "pro" }, recurring: { interval: "year" }, ...price },
        },
      ],
    },
    ...overrides,
  } as unknown as Stripe.Subscription;
}

describe("subscription access", () => {
  it("allows writing only while trialing, active or retrying a payment", () => {
    for (const status of ["trialing", "active", "past_due"]) expect(allowsWriting(status)).toBe(true);
    for (const status of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", null, undefined]) {
      expect(allowsWriting(status)).toBe(false);
    }
  });

  it("asks for a new checkout only when the subscription ended for good", () => {
    for (const status of ["canceled", "incomplete_expired", null]) expect(isEnded(status)).toBe(true);
    for (const status of ["active", "unpaid", "past_due", "incomplete"]) expect(isEnded(status)).toBe(false);
  });
});

describe("toSubscriptionFields", () => {
  it("reads plan, cycle and dates from Stripe", () => {
    expect(toSubscriptionFields(subscription({ status: "trialing", trial_end: 1_700_000_000 }))).toEqual({
      stripeSubscriptionId: "sub_1",
      planId: "pro",
      cycle: "year",
      status: "trialing",
      trialEndsAt: new Date(1_700_000_000_000),
      currentPeriodEnd: new Date(1_800_000_000_000),
      cancelAtPeriodEnd: false,
      discountPercent: null,
      discountCents: null,
      discountDuration: null,
      discountEndsAt: null,
      promoCode: null,
    });
  });

  it("reads the discount and the code used", () => {
    const coupon = { percent_off: 20, amount_off: null, duration: "repeating", duration_in_months: 3 };
    const discounted = subscription({
      discounts: [{ end: 1_790_000_000, source: { type: "coupon", coupon } }],
      metadata: { promo_code: "VERANO20" },
    });
    expect(toSubscriptionFields(discounted)).toMatchObject({
      discountPercent: 20,
      discountCents: null,
      discountDuration: "repeating",
      discountEndsAt: new Date(1_790_000_000_000),
      promoCode: "VERANO20",
    });
  });

  it("detects a scheduled cancellation in either form", () => {
    expect(toSubscriptionFields(subscription({ cancel_at_period_end: true }))?.cancelAtPeriodEnd).toBe(true);
    expect(toSubscriptionFields(subscription({ cancel_at: 1_800_000_000 }))?.cancelAtPeriodEnd).toBe(true);
  });

  it("ignores subscriptions of other products", () => {
    expect(toSubscriptionFields(subscription({}, { metadata: {} }))).toBeNull();
    expect(toSubscriptionFields(subscription({}, { metadata: { app: "trimestra", plan: "gold" } }))).toBeNull();
  });
});

describe("pickSubscription", () => {
  it("prefers the one with access over a newer canceled one", () => {
    const picked = pickSubscription([
      subscription({ id: "new", status: "canceled", created: 300 }),
      subscription({ id: "live", status: "active", created: 100 }),
      subscription({ id: "unpaid", status: "unpaid", created: 200 }),
    ]);
    expect(picked?.stripeSubscriptionId).toBe("live");
  });

  it("keeps the newest when all ended, and null when there are none", () => {
    const ended = [subscription({ id: "a", status: "canceled", created: 1 }), subscription({ id: "b", status: "canceled", created: 2 })];
    expect(pickSubscription(ended)?.stripeSubscriptionId).toBe("b");
    expect(pickSubscription([])).toBeNull();
  });
});

describe("promoCodeHistory", () => {
  it("remembers the codes of every past subscription", () => {
    expect(promoCodeHistory([])).toEqual({ hadSubscription: false, usedPromoCodeIds: [] });
    expect(
      promoCodeHistory([subscription({ metadata: { promo_code_id: "promo_1" } }), subscription()]),
    ).toEqual({ hadSubscription: true, usedPromoCodeIds: ["promo_1"] });
  });
});
