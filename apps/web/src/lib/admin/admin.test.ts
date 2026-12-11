import { describe, expect, it } from "vitest";
import { isListedEmail } from "./emails";
import { summarizeSubscriptions } from "./summary";

describe("isListedEmail", () => {
  it("ignores case and spaces", () => {
    expect(isListedEmail("Ana@Example.com", "luis@example.com, ana@example.com ")).toBe(true);
  });

  it("only accepts whole addresses", () => {
    expect(isListedEmail("ana@example.com", "mariana@example.com")).toBe(false);
    expect(isListedEmail("example.com", "ana@example.com")).toBe(false);
  });

  it("accepts nobody when the list is empty", () => {
    expect(isListedEmail("ana@example.com", undefined)).toBe(false);
    expect(isListedEmail("ana@example.com", "")).toBe(false);
    expect(isListedEmail("", ",")).toBe(false);
  });
});

describe("summarizeSubscriptions", () => {
  it("counts each status and only adds up what is being paid", () => {
    expect(
      summarizeSubscriptions([
        { status: "active", planId: "autonomo", cycle: "month" },
        { status: "active", planId: "autonomo", cycle: "year" },
        { status: "trialing", planId: "autonomo", cycle: "month" },
        { status: "past_due", planId: "autonomo", cycle: "month" },
        { status: "canceled", planId: "autonomo", cycle: "month" },
        { status: null, planId: null, cycle: null },
      ]),
    ).toEqual({ active: 2, trialing: 1, pastDue: 1, monthlyCents: 1100 });
  });
});
