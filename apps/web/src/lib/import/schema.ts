import { z } from "zod";
import { cents, clientInput, documentBase, expenseInput, isoDate, text } from "@/lib/actions/schemas";

/** What the browser sends after the review. Clients go by name: the server finds or creates them. */

const importedClient = clientInput.pick({ name: true, nif: true, address: true }).extend({
  name: text(200).min(1, "Falta el cliente."),
});

const importedDocument = {
  number: text(32).min(1, "Falta el número."),
  date: isoDate,
  client: importedClient,
  lines: documentBase.lines,
  taxRateId: documentBase.taxRateId,
  irpfPercent: documentBase.irpfPercent,
};

export const importedInvoice = z.object({
  ...importedDocument,
  dueDate: isoDate.nullable(),
  voided: z.boolean(),
  /** Collected in full. */
  payment: z.object({ date: isoDate, method: text(100) }).nullable(),
});

export const importedQuote = z.object({ ...importedDocument, validUntil: isoDate });

export const importedExpense = expenseInput.omit({ recurring: true }).extend({ base: cents.min(1, "Falta el importe.") });

export const importedClientRow = clientInput.omit({ kind: true });

/** Per import; also keeps the request under the 1 MB that server actions accept. */
export const MAX_RECORDS = 1000;

export const importInput = z
  .object({
    invoices: z.array(importedInvoice),
    quotes: z.array(importedQuote),
    expenses: z.array(importedExpense),
    clients: z.array(importedClientRow),
  })
  .refine(
    (input) => {
      const total = Object.values(input).reduce((sum, list) => sum + list.length, 0);
      return total > 0 && total <= MAX_RECORDS;
    },
    `Importa entre 1 y ${MAX_RECORDS} registros cada vez.`,
  );

export type ImportInput = z.infer<typeof importInput>;

export interface ImportSummary {
  invoices: number;
  quotes: number;
  expenses: number;
  /** Including the ones created for their invoices and quotes. */
  clients: number;
}
