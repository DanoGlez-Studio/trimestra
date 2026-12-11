import { addDays, computeInvoiceTotals, findDocumentRate, formatDate, formatEUR, type Cents } from "@trimestra/core";
import type { z } from "zod";
import { normalize } from "./cells";
import type { DraftClient, DraftDocument, DraftExpense, Drafts } from "./drafts";
import { importedClientRow, importedExpense, importedInvoice, importedQuote, type ImportInput } from "./schema";

/** What the workspace already has, so importing the same file twice adds nothing. */
export interface ExistingRecords {
  invoiceNumbers: string[];
  quoteNumbers: string[];
  /** Normalized names and tax ids. */
  clients: string[];
  /** See `expenseId`. */
  expenses: string[];
}

export interface ReviewOptions {
  /** For the documents whose file does not say the tax. */
  defaultTaxRateId: string;
  /** Records as collected the invoices without payment data. */
  markAsPaid: boolean;
}

export interface Review {
  key: string;
  /** It cannot be imported until these are solved. */
  errors: string[];
  /** It can be imported, but is worth a look. */
  warnings: string[];
  /** Already in Trimestra. */
  duplicate: boolean;
  /** Whether it starts selected. */
  suggested: boolean;
}

export interface DocumentReview extends Review {
  total: Cents;
}

export interface Reviews {
  invoices: DocumentReview[];
  quotes: DocumentReview[];
  expenses: Review[];
  clients: Review[];
}

export const expenseId = (e: { date: string; supplier: string; base: Cents; tax: Cents }) =>
  [e.date, normalize(e.supplier), e.base + e.tax].join("|");

/** Trimestra's own quotes are `P-0001-26`: the same format keeps the series going. */
export const quoteNumber = (number: string) => (/^\d{4,}-\d{2}$/.test(number.trim()) ? `P-${number.trim()}` : number.trim());

function toInvoice(draft: DraftDocument, options: ReviewOptions): ImportInput["invoices"][number] {
  let payment = draft.payment;
  if (!payment && options.markAsPaid && !draft.voided) payment = { date: draft.date, method: "" };
  // A collection cannot come before its invoice: usually a typo in the year.
  if (payment && payment.date < draft.date) payment = { ...payment, date: draft.date };
  return {
    number: draft.number.trim(),
    date: draft.date,
    dueDate: draft.dueDate,
    client: draft.client,
    lines: draft.lines,
    taxRateId: draft.taxRateId ?? options.defaultTaxRateId,
    irpfPercent: draft.irpfPercent,
    voided: draft.voided,
    payment: draft.voided ? null : payment,
  };
}

function toQuote(draft: DraftDocument, options: ReviewOptions): ImportInput["quotes"][number] {
  const { number, date, client, lines, taxRateId, irpfPercent } = toInvoice(draft, options);
  const validUntil = draft.dueDate ?? (date ? addDays(date, 30) : "");
  return { number: quoteNumber(number), date, client, lines, taxRateId, irpfPercent, validUntil };
}

const toExpense = ({ date, supplier, category, base, tax, deductible }: DraftExpense): ImportInput["expenses"][number] => ({
  date,
  supplier,
  category,
  base,
  tax,
  deductible,
});

const toClient = ({ name, nif, email, address }: DraftClient): ImportInput["clients"][number] => ({ name, nif, email, address });

const messagesOf = (schema: z.ZodType, value: unknown): string[] => {
  const parsed = schema.safeParse(value);
  return parsed.success ? [] : [...new Set(parsed.error.issues.map((issue) => issue.message))];
};

const finish = (review: Omit<Review, "suggested">, unlikely = false): Review => ({
  ...review,
  suggested: review.errors.length === 0 && !review.duplicate && !unlikely,
});

function reviewDocuments(
  drafts: readonly DraftDocument[],
  kind: "invoices" | "quotes",
  existing: ReadonlySet<string>,
  options: ReviewOptions,
): DocumentReview[] {
  const numberOf = (draft: DraftDocument) => (kind === "quotes" ? quoteNumber(draft.number) : draft.number.trim());
  const seen = new Map<string, number>();
  for (const draft of drafts) seen.set(numberOf(draft), (seen.get(numberOf(draft)) ?? 0) + 1);

  return drafts.map((draft) => {
    const input = kind === "invoices" ? toInvoice(draft, options) : toQuote(draft, options);
    const errors = messagesOf(kind === "invoices" ? importedInvoice : importedQuote, input);
    const warnings = [...draft.notices];
    const number = numberOf(draft);
    const duplicate = Boolean(number) && existing.has(number);
    if (duplicate) errors.push(`Ya tienes ${kind === "invoices" ? "una factura" : "un presupuesto"} con el número ${number}.`);
    else if (number && seen.get(number)! > 1) errors.push(`El número ${number} está repetido en el archivo.`);

    const { total } = computeInvoiceTotals({
      lines: draft.lines,
      taxPercent: findDocumentRate(input.taxRateId).percent,
      irpfPercent: draft.irpfPercent,
    });
    const gap = draft.statedTotal === null ? 0 : Math.abs(total - draft.statedTotal);
    if (gap > 0) {
      const message = `El archivo dice ${formatEUR(draft.statedTotal!)} y la suma da ${formatEUR(total)}.`;
      // Up to 2 cents is how each program rounds; more means something was read wrong.
      (gap > 2 ? errors : warnings).push(message);
    }
    if (draft.payment && draft.payment.date < draft.date) {
      warnings.push(`El cobro (${formatDate(draft.payment.date)}) es anterior a la factura: usaremos la fecha de la factura.`);
    }
    return { ...finish({ key: draft.key, errors, warnings, duplicate }), total };
  });
}

export function reviewDrafts(drafts: Drafts, existing: ExistingRecords, options: ReviewOptions): Reviews {
  const expenses = new Set(existing.expenses);
  const clients = new Set(existing.clients);
  return {
    invoices: reviewDocuments(drafts.invoices, "invoices", new Set(existing.invoiceNumbers), options),
    quotes: reviewDocuments(drafts.quotes, "quotes", new Set(existing.quoteNumbers), options),
    expenses: drafts.expenses.map((draft) => {
      const duplicate = expenses.has(expenseId(draft));
      const warnings = [...draft.notices, ...(duplicate ? ["Ya tienes un gasto igual."] : [])];
      return finish({ key: draft.key, errors: messagesOf(importedExpense, toExpense(draft)), warnings, duplicate }, draft.unlikely);
    }),
    clients: drafts.clients.map((draft) => {
      const ids = [normalize(draft.name), normalize(draft.nif)].filter(Boolean);
      const duplicate = ids.some((id) => clients.has(id));
      ids.forEach((id) => clients.add(id));
      const errors = messagesOf(importedClientRow, toClient(draft));
      return finish({ key: draft.key, errors, warnings: duplicate ? ["Este cliente ya está."] : [], duplicate });
    }),
  };
}

/** The selected records, ready for the server. `selected` holds draft keys. */
export function toImportInput(drafts: Drafts, selected: ReadonlySet<string>, options: ReviewOptions): ImportInput {
  const chosen = <T extends { key: string }>(list: T[]) => list.filter((draft) => selected.has(draft.key));
  return {
    invoices: chosen(drafts.invoices).map((draft) => toInvoice(draft, options)),
    quotes: chosen(drafts.quotes).map((draft) => toQuote(draft, options)),
    expenses: chosen(drafts.expenses).map(toExpense),
    clients: chosen(drafts.clients).map(toClient),
  };
}
