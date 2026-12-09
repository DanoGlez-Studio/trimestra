import { type Cents, percentOf } from "./money";

export type InvoiceStatus = "draft" | "issued" | "partially_paid" | "paid" | "overdue" | "void";
export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected" | "expired";

export interface InvoiceLine {
  description: string;
  quantity: number;
  unitPrice: Cents;
}

export interface InvoiceTotalsInput {
  lines: InvoiceLine[];
  /** Indirect tax percentage (IGIC or IVA). */
  taxPercent: number;
  /** IRPF withholding percentage, 0 when it does not apply. */
  irpfPercent: number;
}

export interface InvoiceTotals {
  lineTotals: Cents[];
  base: Cents;
  tax: Cents;
  irpf: Cents;
  total: Cents;
}

export function lineTotal(line: InvoiceLine): Cents {
  return Math.round(line.quantity * line.unitPrice);
}

/**
 * Tax and withholding are computed once on the whole taxable base and rounded
 * to the cent, as is usual on Spanish invoices.
 */
export function computeInvoiceTotals({ lines, taxPercent, irpfPercent }: InvoiceTotalsInput): InvoiceTotals {
  const lineTotals = lines.map(lineTotal);
  const base = lineTotals.reduce((sum, t) => sum + t, 0);
  const tax = percentOf(base, taxPercent);
  const irpf = percentOf(base, irpfPercent);
  return { lineTotals, base, tax, irpf, total: base + tax - irpf };
}

/** Invoice number with a yearly series: `0011-26`. */
export function formatInvoiceNumber(sequence: number, year: number, prefix = ""): string {
  return `${prefix}${String(sequence).padStart(4, "0")}-${String(year % 100).padStart(2, "0")}`;
}

export function amountDue(total: Cents, payments: Cents[]): Cents {
  return Math.max(0, total - payments.reduce((sum, p) => sum + p, 0));
}

/**
 * Status derived from payments and due date. A draft or void invoice keeps its
 * status; otherwise it is paid, partially paid, overdue or issued.
 */
export function deriveInvoiceStatus(input: {
  status: InvoiceStatus;
  total: Cents;
  payments: Cents[];
  dueDate: string | null;
  today: string;
}): InvoiceStatus {
  const { status, total, payments, dueDate, today } = input;
  if (status === "draft" || status === "void") return status;
  const paid = payments.reduce((sum, p) => sum + p, 0);
  if (paid >= total) return "paid";
  if (dueDate && dueDate < today) return "overdue";
  if (paid > 0) return "partially_paid";
  return "issued";
}

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: "Borrador",
  issued: "Emitida",
  partially_paid: "Cobrada parcialmente",
  paid: "Cobrada",
  overdue: "Vencida",
  void: "Anulada",
};

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  draft: "Borrador",
  sent: "Enviado",
  accepted: "Aceptado",
  rejected: "Rechazado",
  expired: "Caducado",
};
