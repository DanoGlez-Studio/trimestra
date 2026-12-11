import { computeInvoiceTotals, findRate } from "@trimestra/core";
import type { Client, Profile, Quote } from "@/lib/data/types";
import { renderDocumentPdf } from "./document-pdf";
import { DEFAULT_TEMPLATES, type DocumentTemplate } from "./template";

export function quotePdfFilename(quote: Pick<Quote, "number">): string {
  return `Presupuesto-${quote.number || "borrador"}.pdf`;
}

export async function renderQuotePdf(
  quote: Quote,
  client: Client,
  profile: Profile,
  template: DocumentTemplate = DEFAULT_TEMPLATES.quote,
  logo: string | null = null,
): Promise<Uint8Array> {
  const taxRate = findRate(profile.region, quote.taxRateId);
  return renderDocumentPdf(
    {
      kind: "quote",
      number: quote.number || "Borrador",
      date: quote.date,
      deadline: quote.validUntil,
      profile,
      client,
      lines: quote.lines,
      totals: computeInvoiceTotals({
        lines: quote.lines,
        taxPercent: taxRate.percent,
        irpfPercent: quote.irpfPercent,
      }),
      taxLabel: taxRate.label,
      irpfPercent: quote.irpfPercent,
      paymentMethod: "",
      exemptionNote: taxRate.exemptionNote,
    },
    template,
    logo,
  );
}
