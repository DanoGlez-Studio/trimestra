import { describe, expect, it, vi } from "vitest";
import { getClientQuotes } from "@/components/clients/filters";
import { toQuoteViews } from "@/components/quotes/filters";
import type { Client, Profile, Quote } from "@/lib/data/types";
import { renderQuotePdf } from "@/lib/pdf/quote-pdf";
import { ActionError, runAction } from "./common";
import { assertDraftCanBeIssued, assertRateOfRegion } from "./tax-rate";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));
vi.mock("@/lib/workspace", () => ({}));
vi.mock("@/lib/billing/access", () => ({}));

const client: Client = { id: "c1", name: "Cliente", kind: "company", nif: "", email: "", address: "" };
const profile: Profile = { name: "Ana", initials: "A", nif: "", address: "", email: "", phone: "", region: "canarias" };
/** Made while the workspace was in the peninsula. */
const oldQuote: Quote = {
  id: "q1",
  number: "P-0001-26",
  clientId: "c1",
  date: "2026-12-01",
  validUntil: "2026-12-31",
  status: "sent",
  lines: [{ description: "Diseño", quantity: 1, unitPrice: 100000 }],
  taxRateId: "iva-21",
  irpfPercent: 0,
};

describe("documents made before changing the tax region", () => {
  it("keep their amounts in the quote lists", () => {
    expect(toQuoteViews([oldQuote], [client])[0].totals).toMatchObject({ tax: 21000, total: 121000 });
    expect(getClientQuotes([oldQuote], "c1")[0].total).toBe(121000);
  });

  it("still have a PDF", async () => {
    expect((await renderQuotePdf(oldQuote, client, profile)).length).toBeGreaterThan(0);
  });
});

describe("tax rate of new documents", () => {
  it("accepts the current region only, and marks the field", async () => {
    expect(() => assertRateOfRegion("canarias", "igic-7")).not.toThrow();
    const result = await runAction(async () => assertRateOfRegion("canarias", "iva-21"));
    expect(result).toMatchObject({ ok: false, fieldErrors: { taxRateId: expect.stringContaining("IGIC") } });
  });

  it("does not issue a draft with the tax of another region", () => {
    expect(() => assertDraftCanBeIssued("peninsula", "iva-10")).not.toThrow();
    expect(() => assertDraftCanBeIssued("canarias", "iva-21")).toThrow(ActionError);
  });
});
