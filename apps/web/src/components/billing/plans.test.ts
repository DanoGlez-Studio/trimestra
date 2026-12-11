import { describe, expect, it } from "vitest";
import { PLANS, resolveCheckoutSelection } from "./plans";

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
