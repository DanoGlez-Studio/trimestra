import { findDocumentRate, type InvoiceStatus, type InvoiceTotals } from "@trimestra/core";
import type { Client, Invoice, Profile } from "@/lib/data/types";
import { renderDocumentPdf } from "./document-pdf";
import { DEFAULT_TEMPLATES, type DocumentTemplate } from "./template";

/** Same shape as `InvoiceView` in `@/lib/data`, kept local to avoid `server-only`. */
export type InvoiceView = Invoice & {
  client: Client;
  totals: InvoiceTotals;
  paid: number;
  due: number;
  displayStatus: InvoiceStatus;
  exemptionNote?: string;
};

const isDraft = (invoice: Pick<InvoiceView, "number" | "status">) =>
  invoice.status === "draft" || invoice.number === "Borrador";

export function invoicePdfFilename(invoice: Pick<InvoiceView, "number" | "status">): string {
  return isDraft(invoice) ? "Factura-borrador.pdf" : `Factura-${invoice.number}.pdf`;
}

export async function renderInvoicePdf(
  invoice: InvoiceView,
  profile: Profile,
  template: DocumentTemplate = DEFAULT_TEMPLATES.invoice,
  logo: string | null = null,
): Promise<Uint8Array> {
  const taxRate = findDocumentRate(invoice.taxRateId);
  return renderDocumentPdf(
    {
      kind: "invoice",
      number: isDraft(invoice) ? "Borrador" : invoice.number,
      date: invoice.date,
      deadline: invoice.dueDate,
      profile,
      client: invoice.client,
      lines: invoice.lines,
      totals: invoice.totals,
      taxLabel: taxRate.label,
      irpfPercent: invoice.irpfPercent,
      paymentMethod: invoice.paymentMethod,
      exemptionNote: invoice.exemptionNote ?? taxRate.exemptionNote,
      notes: invoice.notes,
    },
    template,
    logo,
  );
}
