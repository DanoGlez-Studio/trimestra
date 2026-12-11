import { describe, expect, it } from "vitest";
import { isPremiumActive, keepsCharging, premiumDurationLabel, premiumEnd } from "./premium";

const TODAY = "2026-12-11";

describe("premium access", () => {
  it("lasts through the whole last day in Spain", () => {
    const grant = premiumEnd("2026-12-31", TODAY);
    if ("problem" in grant) throw new Error(grant.problem);
    expect(isPremiumActive(grant, new Date("2026-12-31T22:59:59Z"))).toBe(true);
    expect(isPremiumActive(grant, new Date("2026-12-31T23:00:00Z"))).toBe(false);
    expect(premiumDurationLabel(grant)).toBe("hasta el 31/12/2026");
  });

  it("may have no end, and nobody has it by default", () => {
    expect(premiumEnd(null, TODAY)).toEqual({ endsAt: null });
    expect(isPremiumActive({ endsAt: null }, new Date())).toBe(true);
    expect(isPremiumActive(null, new Date())).toBe(false);
  });

  it("accepts today, but not past, far or invalid days", () => {
    expect(premiumEnd(TODAY, TODAY)).toHaveProperty("endsAt");
    for (const day of ["2026-12-10", "2040-01-01", "", "2026-13-01"]) {
      expect(premiumEnd(day, TODAY)).toHaveProperty("problem");
    }
  });

  it("knows which subscriptions would still be charged", () => {
    expect(keepsCharging({ status: "trialing", cancelAtPeriodEnd: false })).toBe(true);
    expect(keepsCharging({ status: "active", cancelAtPeriodEnd: true })).toBe(false);
    expect(keepsCharging({ status: "canceled", cancelAtPeriodEnd: false })).toBe(false);
    expect(keepsCharging({ status: null, cancelAtPeriodEnd: false })).toBe(false);
    expect(keepsCharging(null)).toBe(false);
  });
});
