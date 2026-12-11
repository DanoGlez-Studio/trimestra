import { describe, expect, it } from "vitest";
import type { StoredDiscount } from "@/lib/billing/discounts";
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
  const now = new Date("2026-12-11T12:00:00Z");
  const row = (status: string | null, cycle: string | null, discount: Partial<StoredDiscount> = {}) => ({
    status,
    planId: status && "autonomo",
    cycle,
    discountPercent: null,
    discountCents: null,
    discountDuration: null,
    discountEndsAt: null,
    ...discount,
  });

  it("counts each status and only adds up what is being paid", () => {
    const rows = [
      row("active", "month"),
      row("active", "year"),
      row("trialing", "month"),
      row("past_due", "month"),
      row("canceled", "month"),
      row(null, null),
    ];
    expect(summarizeSubscriptions(rows, now)).toEqual({ active: 2, trialing: 1, pastDue: 1, monthlyCents: 1100 });
  });

  it("subtracts lasting discounts, not the ones that ended or are for a single charge", () => {
    const half = { discountPercent: 50 };
    const monthly = (discount: Partial<StoredDiscount>) =>
      summarizeSubscriptions([row("active", "month", discount)], now).monthlyCents;
    expect(monthly({ ...half, discountDuration: "forever" })).toBe(300);
    expect(monthly({ ...half, discountDuration: "repeating", discountEndsAt: new Date("2027-01-01") })).toBe(300);
    expect(monthly({ ...half, discountDuration: "repeating", discountEndsAt: new Date("2026-12-01") })).toBe(600);
    expect(monthly({ ...half, discountDuration: "once" })).toBe(600);
  });
});
