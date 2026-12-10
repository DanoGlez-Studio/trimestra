import { describe, expect, it } from "vitest";
import { nextInvoiceNumber } from "./invoice-number";
import { clientInput, expenseInput, invoiceInput, paymentInput } from "./schemas";

describe("nextInvoiceNumber", () => {
  it("starts the yearly series at 0001", () => {
    expect(nextInvoiceNumber([], 2026)).toBe("0001-26");
  });

  it("continues after the highest number of the same year only", () => {
    expect(nextInvoiceNumber(["0011-25", "0003-26", "0012-26", null, "0002-26"], 2026)).toBe("0013-26");
    expect(nextInvoiceNumber(["0011-25", "0003-26"], 2027)).toBe("0001-27");
  });

  it("ignores numbers that do not follow the pattern", () => {
    expect(nextInvoiceNumber(["Borrador", "abc-26", "0004-26"], 2026)).toBe("0005-26");
  });
});

const validInvoice = {
  clientId: "c1",
  date: "2026-12-22",
  dueDate: null,
  lines: [{ description: "Desarrollo web", quantity: 1, unitPrice: 114097 }],
  taxRateId: "igic-7",
  irpfPercent: 15,
  paymentMethod: "Transferencia",
};

describe("invoice validation", () => {
  it("accepts a valid invoice", () => {
    expect(invoiceInput.safeParse(validInvoice).success).toBe(true);
  });

  it("requires at least one line, a client and known tax rates", () => {
    const result = invoiceInput.safeParse({ ...validInvoice, clientId: "", lines: [], taxRateId: "iva-99", irpfPercent: 12 });
    expect(result.success).toBe(false);
    const fields = result.error!.issues.map((i) => i.path.join("."));
    expect(fields).toEqual(expect.arrayContaining(["clientId", "lines", "taxRateId", "irpfPercent"]));
  });

  it("rejects fractional cents and negative amounts", () => {
    expect(invoiceInput.safeParse({ ...validInvoice, lines: [{ description: "x", quantity: 1, unitPrice: 10.5 }] }).success).toBe(false);
    expect(invoiceInput.safeParse({ ...validInvoice, lines: [{ description: "x", quantity: 1, unitPrice: -1 }] }).success).toBe(false);
  });
});

describe("other validations", () => {
  it("validates clients", () => {
    expect(clientInput.safeParse({ name: "Ana", kind: "individual", nif: "", email: "", address: "" }).success).toBe(true);
    expect(clientInput.safeParse({ name: " ", kind: "individual", nif: "", email: "x", address: "" }).success).toBe(false);
  });

  it("validates payments and expenses", () => {
    expect(paymentInput.safeParse({ invoiceId: "i1", date: "2026-12-01", amount: 0, method: "" }).success).toBe(false);
    expect(
      expenseInput.safeParse({
        date: "2026-12-01",
        supplier: "Hetzner",
        category: "Servidores",
        base: 758,
        tax: 0,
        deductible: true,
        recurring: "monthly",
      }).success,
    ).toBe(true);
  });
});
