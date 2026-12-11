import { describe, expect, it } from "vitest";
import { checkoutHref, PLANS, resolveCheckoutSelection, yearlySavingsCents } from "./plans";

describe("resolveCheckoutSelection", () => {
  it("never returns a plan that is not on sale", () => {
    for (const id of [...Object.keys(PLANS), "gold", undefined]) {
      expect(resolveCheckoutSelection(id, "month").plan.available).toBe(true);
    }
  });

  it("keeps the requested cycle and defaults to yearly", () => {
    expect(resolveCheckoutSelection("autonomo", "month").cycle).toBe("month");
    expect(resolveCheckoutSelection("autonomo", undefined).cycle).toBe("year");
  });
});

describe("yearlySavingsCents", () => {
  it("compares a year paid at once with twelve months", () => {
    expect(yearlySavingsCents(PLANS.autonomo)).toBe(1200);
    expect(yearlySavingsCents(PLANS.gestoria)).toBe(0);
  });
});

describe("checkoutHref", () => {
  it("keeps the discount code when there is one", () => {
    expect(checkoutHref("autonomo", "month")).toBe("/checkout?plan=autonomo&cycle=month");
    expect(checkoutHref("autonomo", "year", "HOLA10")).toBe("/checkout?plan=autonomo&cycle=year&codigo=HOLA10");
  });
});
