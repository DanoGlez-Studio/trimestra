import { REGIONS, computeInvoiceTotals, type InvoiceLine } from "@trimestra/core";
import type { Client, Profile } from "@/lib/data/types";
import { renderDocumentPdf } from "./document-pdf";
import type { DocumentKind, DocumentTemplate } from "./template";

const CLIENT: Client = {
  id: "sample",
  name: "Cliente de ejemplo S.L.",
  kind: "company",
  nif: "B00000000",
  email: "cliente@ejemplo.test",
  address: "Calle Ejemplo 1, 00000 Ciudad",
};

const LINES: InvoiceLine[] = [
  { description: "Diseño de la página de inicio", quantity: 10, unitPrice: 2000 },
  { description: "Sistema de reservas", quantity: 3.5, unitPrice: 2000 },
  { description: "Puesta en marcha", quantity: 2, unitPrice: 1500 },
];

/** The preview of the editor: the owner's own data with a made-up client and lines. */
export function renderSamplePdf(
  kind: DocumentKind,
  template: DocumentTemplate,
  logo: string | null,
  profile: Profile,
): Promise<Uint8Array> {
  const rate = REGIONS[profile.region].rates[0];
  return renderDocumentPdf(
    {
      kind,
      number: kind === "invoice" ? "0001-26" : "P-0001-26",
      date: "2026-01-15",
      deadline: "2026-02-15",
      profile,
      client: CLIENT,
      lines: LINES,
      totals: computeInvoiceTotals({ lines: LINES, taxPercent: rate.percent, irpfPercent: 0 }),
      taxLabel: rate.label,
      irpfPercent: 0,
      paymentMethod: kind === "invoice" ? "Transferencia" : "",
      exemptionNote: rate.exemptionNote,
    },
    template,
    logo,
  );
}
