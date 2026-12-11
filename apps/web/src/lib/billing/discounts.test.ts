import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
import {
  chargesLabel,
  currentDiscountLabel,
  discountedCents,
  endOfDayInSpain,
  promoCodeProblem,
  promoCodeStatus,
  startOfDayInSpain,
  toPromoCode,
  type PromoCode,
} from "./discounts";

const NOW = new Date("2026-12-11T12:00:00Z");
const before = new Date("2026-12-01T00:00:00Z");
const after = new Date("2026-12-31T00:00:00Z");

const promo = (overrides: Partial<PromoCode> = {}): PromoCode => ({
  id: "promo_1",
  code: "VERANO20",
  discount: { percentOff: 20, amountOffCents: null, duration: "once", months: null },
  enabled: true,
  startsAt: null,
  expiresAt: null,
  maxUses: null,
  uses: 0,
  newCustomersOnly: false,
  createdAt: before,
  ...overrides,
});
const nobody = { hadSubscription: false, usedPromoCodeIds: [] };

/** formatEUR separates the symbol with a non-breaking space. */
const plain = (text: string | null) => text?.replace(/ | /g, " ");

describe("toPromoCode", () => {
  const stripeCode = (metadata: Record<string, string>) =>
    ({
      id: "promo_1",
      code: "VERANO20",
      active: true,
      created: 1_796_000_000,
      expires_at: null,
      max_redemptions: 5,
      times_redeemed: 2,
      metadata,
      promotion: { type: "coupon", coupon: { percent_off: 20, amount_off: null, duration: "once", duration_in_months: null } },
    }) as unknown as Stripe.PromotionCode;

  it("reads our limits from the metadata", () => {
    expect(toPromoCode(stripeCode({ app: "trimestra", starts_at: "1796000000", new_customers_only: "true" }), "trimestra")).toMatchObject({
      startsAt: new Date(1_796_000_000_000),
      newCustomersOnly: true,
      maxUses: 5,
      uses: 2,
    });
    expect(toPromoCode(stripeCode({ app: "trimestra" }), "trimestra")).toMatchObject({ startsAt: null, newCustomersOnly: false });
  });

  it("ignores codes of other products in the same Stripe account", () => {
    expect(toPromoCode(stripeCode({}), "trimestra")).toBeNull();
    expect(toPromoCode(stripeCode({ app: "bots" }), "trimestra")).toBeNull();
  });
});

describe("promoCodeStatus", () => {
  it("says why a code does not work", () => {
    expect(promoCodeStatus(promo(), NOW)).toBe("active");
    expect(promoCodeStatus(promo({ startsAt: after }), NOW)).toBe("scheduled");
    expect(promoCodeStatus(promo({ enabled: false }), NOW)).toBe("disabled");
    // Stripe switches these off by itself; the reason matters more.
    expect(promoCodeStatus(promo({ enabled: false, expiresAt: before }), NOW)).toBe("expired");
    expect(promoCodeStatus(promo({ enabled: false, maxUses: 3, uses: 3 }), NOW)).toBe("exhausted");
  });

  it("expires at the exact instant", () => {
    expect(promoCodeStatus(promo({ expiresAt: NOW }), NOW)).toBe("expired");
    expect(promoCodeStatus(promo({ startsAt: NOW }), NOW)).toBe("active");
  });
});

describe("promoCodeProblem", () => {
  it("accepts a working code", () => {
    expect(promoCodeProblem(promo(), nobody, NOW)).toBeNull();
    expect(promoCodeProblem(promo(), { hadSubscription: true, usedPromoCodeIds: ["other"] }, NOW)).toBeNull();
  });

  it("rejects unknown, switched off, early, late and used up codes", () => {
    for (const code of [
      null,
      promo({ enabled: false }),
      promo({ startsAt: after }),
      promo({ expiresAt: before }),
      promo({ maxUses: 1, uses: 1 }),
    ]) {
      expect(promoCodeProblem(code, nobody, NOW)).toBeTruthy();
    }
  });

  it("works once per account", () => {
    expect(promoCodeProblem(promo(), { hadSubscription: true, usedPromoCodeIds: ["promo_1"] }, NOW)).toMatch(/Ya has usado/);
  });

  it("can be limited to the first subscription", () => {
    const welcome = promo({ newCustomersOnly: true });
    expect(promoCodeProblem(welcome, nobody, NOW)).toBeNull();
    expect(promoCodeProblem(welcome, { hadSubscription: true, usedPromoCodeIds: [] }, NOW)).toMatch(/primera suscripción/);
  });
});

describe("prices", () => {
  it("never goes below zero", () => {
    expect(discountedCents(600, { percentOff: 20, amountOffCents: null })).toBe(480);
    expect(discountedCents(600, { percentOff: 100, amountOffCents: null })).toBe(0);
    expect(discountedCents(600, { percentOff: null, amountOffCents: 1000 })).toBe(0);
  });

  it("explains what will be charged", () => {
    const half = { percentOff: 50, amountOffCents: null };
    expect(plain(chargesLabel(600, "month", null))).toBe("6,00 € al mes");
    expect(plain(chargesLabel(600, "month", { ...half, duration: "forever", months: null }))).toBe("3,00 € al mes");
    expect(plain(chargesLabel(600, "month", { ...half, duration: "once", months: null }))).toBe(
      "3,00 € en el primer cobro y 6,00 € al mes después",
    );
    expect(plain(chargesLabel(600, "month", { ...half, duration: "repeating", months: 3 }))).toBe(
      "3,00 € en cada cobro durante 3 meses y 6,00 € al mes después",
    );
    // Three months of a yearly plan are one charge.
    expect(plain(chargesLabel(6000, "year", { ...half, duration: "repeating", months: 3 }))).toBe(
      "30,00 € en el primer cobro y 60,00 € al año después",
    );
  });
});

describe("currentDiscountLabel", () => {
  const row = { discountPercent: 20, discountCents: null, discountDuration: "repeating" as const, discountEndsAt: after };

  it("hides discounts that already ended", () => {
    expect(plain(currentDiscountLabel(row, NOW))).toBe("20 % hasta el 31/12/2026");
    expect(currentDiscountLabel({ ...row, discountEndsAt: before }, NOW)).toBeNull();
    expect(currentDiscountLabel({ ...row, discountDuration: null, discountEndsAt: null }, NOW)).toBeNull();
  });
});

describe("days in Spain", () => {
  it("follows summer time", () => {
    expect(startOfDayInSpain("2026-12-11").toISOString()).toBe("2026-12-10T23:00:00.000Z");
    expect(startOfDayInSpain("2026-07-01").toISOString()).toBe("2026-06-30T22:00:00.000Z");
    // The clocks change on 2026-03-29 and 2026-10-25: those days last 23 and 25 hours.
    expect(startOfDayInSpain("2026-03-29").toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(endOfDayInSpain("2026-03-29").toISOString()).toBe("2026-03-29T22:00:00.000Z");
    expect(startOfDayInSpain("2026-10-25").toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(endOfDayInSpain("2026-10-25").toISOString()).toBe("2026-10-25T23:00:00.000Z");
  });
});
