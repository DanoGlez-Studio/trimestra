import { describe, expect, it } from "vitest";
import { pingSchema, usageRange } from "./ping";

const ping = {
  installationId: "3f0b8f3e-3a55-4c0e-9a39-0d1c6a5d2f11",
  version: "0.1.0",
  invoices: "11-50",
  clients: "0",
};

describe("usageRange", () => {
  it.each([
    [0, "0"],
    [1, "1-10"],
    [10, "1-10"],
    [11, "11-50"],
    [200, "51-200"],
    [1000, "201-1000"],
    [1001, "1000+"],
  ])("%i → %s", (count, range) => expect(usageRange(count)).toBe(range));
});

describe("pingSchema", () => {
  it("accepts a ping", () => expect(pingSchema.safeParse(ping).success).toBe(true));

  it("rejects exact figures, extra fields and odd versions", () => {
    expect(pingSchema.safeParse({ ...ping, invoices: "37" }).success).toBe(false);
    expect(pingSchema.safeParse({ ...ping, email: "ana@example.com" }).success).toBe(false);
    expect(pingSchema.safeParse({ ...ping, version: "<script>" }).success).toBe(false);
  });
});
