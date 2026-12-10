import { quarterOf, type Quarter } from "@trimestra/core";
import type { Client, Expense, InvoiceView, Quote } from "@/lib/data";

export type DocumentKind = "invoice" | "expense" | "quote";

export const DOCUMENT_KIND_ORDER: readonly DocumentKind[] = ["invoice", "expense", "quote"];

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
  invoice: "Factura",
  expense: "Gasto",
  quote: "Presupuesto",
};

export const DOCUMENT_KIND_FOLDER_LABEL: Record<DocumentKind, string> = {
  invoice: "Facturas emitidas",
  expense: "Gastos",
  quote: "Presupuestos",
};

export interface DocumentEntry {
  id: string;
  kind: DocumentKind;
  name: string;
  linkedLabel: string;
  href: string | null;
  clientId: string | null;
  date: string;
  year: number;
  quarter: Quarter;
  missing: boolean;
}

function slugifyFilename(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function withQuarter(date: string): Pick<DocumentEntry, "date" | "year" | "quarter"> {
  const ref = quarterOf(date);
  return { date, year: ref.year, quarter: ref.quarter };
}

function fromInvoice(invoice: InvoiceView): DocumentEntry {
  return {
    id: `invoice:${invoice.id}`,
    kind: "invoice",
    name: `Factura ${invoice.number}.pdf`,
    linkedLabel: invoice.client.name,
    href: `/app/facturas/${invoice.id}`,
    clientId: invoice.clientId,
    missing: false,
    ...withQuarter(invoice.date),
  };
}

function fromExpense(expense: Expense): DocumentEntry {
  const slug = slugifyFilename(expense.supplier) || "gasto";
  const missing = Boolean(expense.missingReceipt);
  return {
    id: `expense:${expense.id}`,
    kind: "expense",
    name: missing ? `Falta recibo · ${expense.supplier}` : `Ticket-${slug}.pdf`,
    linkedLabel: expense.supplier,
    href: "/app/gastos",
    clientId: null,
    missing,
    ...withQuarter(expense.date),
  };
}

function fromQuote(quote: Quote, client: Client | undefined): DocumentEntry {
  return {
    id: `quote:${quote.id}`,
    kind: "quote",
    name: `Presupuesto ${quote.number}.pdf`,
    linkedLabel: client?.name ?? "Cliente",
    href: "/app/presupuestos",
    clientId: quote.clientId,
    missing: false,
    ...withQuarter(quote.date),
  };
}

/** Builds the read-only document archive from invoices, expenses and quotes. */
export function buildDocumentArchive(
  invoices: readonly InvoiceView[],
  expenses: readonly Expense[],
  quotes: readonly Quote[],
  clients: readonly Client[],
): DocumentEntry[] {
  const clientsById = new Map(clients.map((client) => [client.id, client]));
  const entries: DocumentEntry[] = [
    ...invoices.map(fromInvoice),
    ...expenses.map(fromExpense),
    ...quotes.map((quote) => fromQuote(quote, clientsById.get(quote.clientId))),
  ];
  return entries.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return a.name.localeCompare(b.name, "es");
  });
}

export interface DocumentFolderSummary {
  kind: DocumentKind;
  label: string;
  count: number;
}

/** Counts documents per kind for the folder cards. */
export function summarizeDocumentFolders(documents: readonly DocumentEntry[]): DocumentFolderSummary[] {
  const counts: Record<DocumentKind, number> = { invoice: 0, expense: 0, quote: 0 };
  for (const doc of documents) {
    counts[doc.kind] += 1;
  }
  return DOCUMENT_KIND_ORDER.map((kind) => ({
    kind,
    label: DOCUMENT_KIND_FOLDER_LABEL[kind],
    count: counts[kind],
  }));
}

/** Distinct years present in the archive (plus today), newest first. */
export function getDocumentYears(documents: readonly DocumentEntry[], todayIso: string): number[] {
  const years = new Set<number>([quarterOf(todayIso).year]);
  for (const doc of documents) {
    years.add(doc.year);
  }
  return Array.from(years).sort((a, b) => b - a);
}

/** Clients that appear linked to at least one document, sorted by name. */
export function getDocumentClients(
  documents: readonly DocumentEntry[],
  clients: readonly Client[],
): Client[] {
  const ids = new Set<string>();
  for (const doc of documents) {
    if (doc.clientId) ids.add(doc.clientId);
  }
  return clients.filter((client) => ids.has(client.id)).sort((a, b) => a.name.localeCompare(b.name, "es"));
}
