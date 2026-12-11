import { describe, expect, it } from "vitest";
import {
  computeInvoiceTotals,
  deriveInvoiceStatus,
  estimateIndirectTaxes,
  filingDeadline,
  findDocumentRate,
  findRate,
  formatDate,
  formatEUR,
  formatInvoiceNumber,
  formatLongDate,
  indirectTaxTotal,
  isRateOfRegion,
  parseEUR,
  quarterOf,
  quarterRange,
  REGIONS,
  summarizeQuarter,
} from "./index";

describe("money", () => {
  it("formats euros in Spanish style, grouping four-digit numbers", () => {
    expect(formatEUR(114097)).toBe("1.140,97 €");
    expect(formatEUR(95075)).toBe("950,75 €");
    expect(formatEUR(123456789)).toBe("1.234.567,89 €");
    expect(formatEUR(-5)).toBe("-0,05 €");
    expect(formatEUR(0, { symbol: false })).toBe("0,00");
  });

  it("parses Spanish and dotted input", () => {
    expect(parseEUR("1.140,97")).toBe(114097);
    expect(parseEUR("1140.97")).toBe(114097);
    expect(parseEUR("12 €")).toBe(1200);
    expect(parseEUR("abc")).toBeNull();
    expect(parseEUR("")).toBeNull();
  });
});

describe("dates", () => {
  it("formats dates", () => {
    expect(formatDate("2026-12-29")).toBe("29/12/2026");
    expect(formatLongDate("2026-12-22")).toBe("Martes 22/12/2026");
  });

  it("computes quarters and ranges", () => {
    expect(quarterOf("2026-02-28")).toEqual({ year: 2026, quarter: 1 });
    expect(quarterOf("2026-12-31")).toEqual({ year: 2026, quarter: 4 });
    expect(quarterRange({ year: 2026, quarter: 1 })).toEqual({ start: "2026-01-01", end: "2026-03-31" });
    expect(quarterRange({ year: 2026, quarter: 4 })).toEqual({ start: "2026-10-01", end: "2026-12-31" });
  });

  it("computes filing deadlines", () => {
    expect(filingDeadline({ year: 2026, quarter: 1 })).toBe("2026-04-20");
    expect(filingDeadline({ year: 2026, quarter: 3 })).toBe("2026-10-20");
    expect(filingDeadline({ year: 2026, quarter: 4 })).toBe("2027-01-30");
  });
});

describe("invoices", () => {
  it("matches a real exempt invoice", () => {
    const t = computeInvoiceTotals({
      lines: [{ description: "Desarrollo aplicación web", quantity: 1, unitPrice: 95075 }],
      taxPercent: 0,
      irpfPercent: 0,
    });
    expect(t).toEqual({ lineTotals: [95075], base: 95075, tax: 0, irpf: 0, total: 95075 });
  });

  it("applies IGIC and IRPF on the base", () => {
    const t = computeInvoiceTotals({
      lines: [
        { description: "Diseño", quantity: 2, unitPrice: 30000 },
        { description: "Hosting", quantity: 1, unitPrice: 1999 },
      ],
      taxPercent: 7,
      irpfPercent: 15,
    });
    expect(t.base).toBe(61999);
    expect(t.tax).toBe(4340);
    expect(t.irpf).toBe(9300);
    expect(t.total).toBe(61999 + 4340 - 9300);
  });

  it("formats invoice numbers with a yearly series", () => {
    expect(formatInvoiceNumber(11, 2025)).toBe("0011-25");
    expect(formatInvoiceNumber(1, 2026, "R")).toBe("R0001-26");
  });

  it("derives the status from payments and due date", () => {
    const base = { total: 10000, dueDate: "2026-12-01", today: "2026-12-22" };
    expect(deriveInvoiceStatus({ ...base, status: "issued", payments: [10000] })).toBe("paid");
    expect(deriveInvoiceStatus({ ...base, status: "issued", payments: [4000] })).toBe("overdue");
    expect(deriveInvoiceStatus({ ...base, dueDate: "2027-01-01", status: "issued", payments: [4000] })).toBe(
      "partially_paid",
    );
    expect(deriveInvoiceStatus({ ...base, dueDate: null, status: "issued", payments: [] })).toBe("issued");
    expect(deriveInvoiceStatus({ ...base, status: "draft", payments: [] })).toBe("draft");
  });
});

describe("quarter summary", () => {
  const invoices = [
    { date: "2026-02-10", base: 300000, tax: 21000, irpf: 0 },
    { date: "2026-05-10", base: 400000, tax: 28000, irpf: 60000 },
    { date: "2026-05-12", base: 999999, tax: 0, irpf: 0, void: true },
  ];
  const expenses = [
    { date: "2026-02-15", base: 50000, tax: 3500, deductible: true },
    { date: "2026-05-15", base: 20000, tax: 1400, deductible: true },
    { date: "2026-05-16", base: 10000, tax: 700, deductible: false },
  ];

  it("summarizes a quarter and ignores void invoices and non-deductible expenses", () => {
    const q1 = summarizeQuarter({ year: 2026, quarter: 1 }, invoices, expenses);
    expect(q1.income).toBe(300000);
    expect(q1.deductibleExpenses).toBe(50000);
    expect(q1.indirectTaxResult).toBe(21000 - 3500);
    expect(q1.incomeTaxPrepayment).toBe(50000); // 20 % of 250.000
  });

  it("makes model 130 cumulative and subtracts withholdings and previous payments", () => {
    const q2 = summarizeQuarter({ year: 2026, quarter: 2 }, invoices, expenses);
    // YTD net = 700.000 - 70.000 = 630.000 → 20 % = 126.000 − 60.000 withheld − 50.000 paid in Q1
    expect(q2.incomeTaxPrepayment).toBe(16000);
  });
});

describe("expense categories", () => {
  it("offers defaults and appends custom ones once", async () => {
    const { mergeExpenseCategories } = await import("./index");
    const merged = mergeExpenseCategories(["Otros", "Coworking", "Coworking", " "]);
    expect(merged[0]).toBe("Software y suscripciones");
    expect(merged.filter((c) => c === "Otros")).toHaveLength(1);
    expect(merged.at(-1)).toBe("Coworking");
  });
});

describe("tax rates", () => {
  it("finds the rate of a document whatever the current region is", () => {
    expect(findDocumentRate("iva-21")).toMatchObject({ percent: 21, region: "peninsula", tax: "IVA" });
    expect(findDocumentRate("igic-7")).toMatchObject({ percent: 7, region: "canarias", tax: "IGIC" });
    expect(() => findDocumentRate("iva-99")).toThrow("iva-99");
  });

  it("only offers the rates of the current region to new documents", () => {
    expect(isRateOfRegion("canarias", "igic-7")).toBe(true);
    expect(isRateOfRegion("canarias", "iva-21")).toBe(false);
    expect(() => findRate("canarias", "iva-21")).toThrow();
  });

  it("never repeats a rate id between regions", () => {
    const ids = Object.values(REGIONS).flatMap((r) => r.rates.map((rate) => rate.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("indirect taxes of a quarter", () => {
  const ref = { year: 2026, quarter: 4 } as const;
  const iva = { date: "2026-10-05", taxRateId: "iva-21", tax: 21000 };
  const igic = { date: "2026-12-05", taxRateId: "igic-7", tax: 3500 };
  const expense = { date: "2026-11-05", base: 100000, tax: 7000, deductible: true };

  it("separates IVA and IGIC, with the expenses in the current region", () => {
    const taxes = estimateIndirectTaxes(ref, [iva, igic], [expense], "canarias");
    expect(taxes).toMatchObject([
      { tax: "IGIC", model: "420", outputTax: 3500, inputTax: 7000, result: -3500 },
      { tax: "IVA", model: "303", outputTax: 21000, inputTax: 0, result: 21000 },
    ]);
    // The IGIC to offset does not reduce the IVA to pay.
    expect(indirectTaxTotal(taxes)).toBe(21000);
  });

  it("keeps the tax a past quarter was invoiced with, expenses included", () => {
    const taxes = estimateIndirectTaxes(ref, [iva], [expense], "canarias");
    expect(taxes).toMatchObject([{ model: "303", outputTax: 21000, inputTax: 7000, result: 14000 }]);
    expect(indirectTaxTotal(taxes)).toBe(14000);
  });

  it("uses the current region without invoices, and ignores other quarters and non-deductible expenses", () => {
    const outside = [{ ...iva, date: "2026-09-30" }];
    const taxes = estimateIndirectTaxes(ref, outside, [{ ...expense, deductible: false }], "canarias");
    expect(taxes).toMatchObject([{ model: "420", outputTax: 0, inputTax: 0 }]);
  });
});
