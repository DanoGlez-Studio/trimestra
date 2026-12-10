import { computeInvoiceTotals, findRate } from "@trimestra/core";
import { describe, expect, it } from "vitest";
import type { Client, Profile, Quote } from "@/lib/data/types";
import { invoicePdfFilename, renderInvoicePdf, type InvoiceView } from "./invoice-pdf";
import { quotePdfFilename, renderQuotePdf } from "./quote-pdf";

const profile: Profile = {
  name: "Alex Rivero Santana",
  initials: "AR",
  nif: "00000000T",
  address: "C/ Ejemplo 12, 38001 Santa Cruz de Tenerife",
  email: "hola@ejemplo.test",
  phone: "600 000 000",
  region: "canarias",
};

const client: Client = {
  id: "c1",
  name: "Panadería Las Mercedes S.L.",
  kind: "company",
  nif: "B76000000",
  email: "pedidos@panaderiamercedes.test",
  address: "Ctra. Las Mercedes 5, 38208 La Laguna",
};

function startsWithPdf(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  );
}

describe("invoice PDF", () => {
  it("renders a PDF whose bytes start with %PDF", async () => {
    const lines = [
      { description: "Mantenimiento web · noviembre", quantity: 1, unitPrice: 45000 },
      { description: "Hosting anual", quantity: 1, unitPrice: 10633 },
    ];
    const taxRate = findRate(profile.region, "igic-7");
    const totals = computeInvoiceTotals({
      lines,
      taxPercent: taxRate.percent,
      irpfPercent: 0,
    });

    const invoice = {
      id: "inv-1",
      number: "0011-26",
      clientId: client.id,
      date: "2026-11-29",
      dueDate: "2026-12-29",
      status: "issued",
      lines,
      taxRateId: "igic-7",
      irpfPercent: 0,
      paymentMethod: "Transferencia",
      notes: "Gracias por tu confianza.",
      payments: [],
      client,
      totals,
      paid: 0,
      due: totals.total,
      displayStatus: "issued",
      exemptionNote: taxRate.exemptionNote,
    } satisfies InvoiceView;

    const bytes = await renderInvoicePdf(invoice, profile);
    expect(startsWithPdf(bytes)).toBe(true);
    expect(invoicePdfFilename(invoice)).toBe("Factura-0011-26.pdf");
    expect(invoicePdfFilename({ number: "Borrador", status: "draft" })).toBe(
      "Factura-borrador.pdf",
    );
  });
});

describe("quote PDF", () => {
  it("renders a PDF whose bytes start with %PDF", async () => {
    const quote: Quote = {
      id: "q1",
      number: "P-0006-26",
      clientId: client.id,
      date: "2026-12-11",
      validUntil: "2027-01-10",
      status: "sent",
      lines: [
        { description: "Desarrollo del sistema de pedidos", quantity: 1, unitPrice: 140000 },
        { description: "Formación al equipo (horas)", quantity: 4, unitPrice: 5000 },
      ],
      taxRateId: "igic-7",
      irpfPercent: 0,
    };

    const bytes = await renderQuotePdf(quote, client, profile);
    expect(startsWithPdf(bytes)).toBe(true);
    expect(quotePdfFilename(quote)).toBe("Presupuesto-P-0006-26.pdf");
  });
});
