import { computeInvoiceTotals, findDocumentRate, fromCents, type InvoiceLine } from "@trimestra/core";
import type { Client, Expense, InvoiceView, Quote } from "@/lib/data";

/*
 * What an agent receives. Amounts are euros (`1140.97`): models read cents as
 * euros too easily. Fields are chosen one by one, so a new column in the
 * database is never exposed by accident.
 */

export const clientSummary = ({ id, name }: Client) => ({ id, name });

export const clientView = ({ id, name, kind, nif, email, address }: Client) => ({ id, name, kind, nif, email, address });

const linesView = (lines: InvoiceLine[]) =>
  lines.map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice: fromCents(unitPrice) }));

export const invoiceSummary = (invoice: InvoiceView) => ({
  id: invoice.id,
  /** Drafts have no number until a person issues them. */
  number: invoice.status === "draft" ? null : invoice.number,
  status: invoice.displayStatus,
  client: clientSummary(invoice.client),
  date: invoice.date,
  dueDate: invoice.dueDate,
  total: fromCents(invoice.totals.total),
  paid: fromCents(invoice.paid),
  pending: invoice.status === "draft" || invoice.status === "void" ? 0 : fromCents(invoice.due),
});

export const invoiceDetail = (invoice: InvoiceView) => ({
  ...invoiceSummary(invoice),
  lines: linesView(invoice.lines),
  base: fromCents(invoice.totals.base),
  tax: fromCents(invoice.totals.tax),
  taxRateId: invoice.taxRateId,
  irpf: fromCents(invoice.totals.irpf),
  irpfPercent: invoice.irpfPercent,
  paymentMethod: invoice.paymentMethod,
  notes: invoice.notes ?? "",
  payments: invoice.payments.map(({ date, amount, method }) => ({ date, amount: fromCents(amount), method })),
});

export function quoteView(quote: Quote, client: Client | undefined) {
  const { base, tax, irpf, total } = computeInvoiceTotals({
    lines: quote.lines,
    taxPercent: findDocumentRate(quote.taxRateId).percent,
    irpfPercent: quote.irpfPercent,
  });
  return {
    id: quote.id,
    number: quote.number,
    status: quote.status,
    client: client ? clientSummary(client) : { id: quote.clientId, name: "" },
    date: quote.date,
    validUntil: quote.validUntil,
    base: fromCents(base),
    tax: fromCents(tax),
    taxRateId: quote.taxRateId,
    irpf: fromCents(irpf),
    irpfPercent: quote.irpfPercent,
    total: fromCents(total),
    convertedInvoiceId: quote.convertedInvoiceId ?? null,
    lines: linesView(quote.lines),
  };
}

export const expenseView = (expense: Expense) => ({
  id: expense.id,
  date: expense.date,
  supplier: expense.supplier,
  category: expense.category,
  base: fromCents(expense.base),
  tax: fromCents(expense.tax),
  total: fromCents(expense.base + expense.tax),
  deductible: expense.deductible,
  recurring: expense.recurring ?? null,
  missingReceipt: expense.missingReceipt ?? false,
});
