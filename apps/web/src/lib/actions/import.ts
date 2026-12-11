"use server";

import { computeInvoiceTotals, findDocumentRate, type InvoiceLine } from "@trimestra/core";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { normalize } from "@/lib/import/cells";
import { importInput, type ImportInput, type ImportSummary } from "@/lib/import/schema";
import { ActionError, requirePerson, requireWritableWorkspace, runAction, type ActionResult } from "./common";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type ImportedClient = { name: string; nif: string; address: string; email?: string };

/** A NIF that starts with a number, or with X, Y or Z, belongs to a person. */
const kindOf = (nif: string) => (/^[\dxyz]/i.test(nif.trim()) ? "individual" : "company");

/**
 * Finds clients by tax id or name, and collects the ones to create. A name with
 * two different tax ids is two clients.
 */
async function clientBook(tx: Tx, workspaceId: string) {
  const known: { id: string; name: string; nif: string }[] = await tx
    .select({ id: schema.clients.id, name: schema.clients.name, nif: schema.clients.nif })
    .from(schema.clients)
    .where(eq(schema.clients.workspaceId, workspaceId))
    .for("update");
  const created: (typeof schema.clients.$inferInsert)[] = [];

  return {
    created,
    idOf({ name, nif, address, email = "" }: ImportedClient): string {
      const sameNif = nif ? known.find((c) => c.nif && normalize(c.nif) === normalize(nif)) : undefined;
      const sameName = known.find((c) => normalize(c.name) === normalize(name) && (!nif || !c.nif));
      const match = sameNif ?? sameName;
      if (match) return match.id;
      const id = crypto.randomUUID();
      known.push({ id, name, nif });
      created.push({ id, workspaceId, name, nif, address, email, kind: kindOf(nif) });
      return id;
    },
  };
}

/** Numbers of the list that are repeated in it or already used. */
function clashes(numbers: string[], used: (string | null)[]): string[] {
  const taken = new Set(used);
  return numbers.filter((number) => {
    if (taken.has(number)) return true;
    taken.add(number);
    return false;
  });
}

const CHUNK = 500;

async function insertAll<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += CHUNK) await insert(rows.slice(i, i + CHUNK));
}

/**
 * Saves the records of a file already reviewed by the person: all or nothing.
 * Invoices were issued elsewhere, so they keep their number and nothing is sent
 * to anybody. New invoices then continue their series.
 */
export async function importRecords(input: ImportInput): Promise<ActionResult<ImportSummary>> {
  const parsed = importInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos antes de importarlos." };
  }
  const { invoices, quotes, expenses, clients } = parsed.data;

  return runAction(async () => {
    await requirePerson();
    const { workspaceId } = await requireWritableWorkspace();

    const summary = await db.transaction(async (tx) => {
      // One import at a time per workspace: two at once could repeat numbers and clients.
      await tx.select({ id: schema.workspaces.id }).from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).for("update");

      const invoiceNumbers = invoices.map((invoice) => invoice.number);
      const quoteNumbers = quotes.map((quote) => quote.number);
      const [usedInvoices, usedQuotes] = [
        invoices.length === 0
          ? []
          : await tx
              .select({ number: schema.invoices.number })
              .from(schema.invoices)
              .where(and(eq(schema.invoices.workspaceId, workspaceId), inArray(schema.invoices.number, invoiceNumbers))),
        quotes.length === 0
          ? []
          : await tx
              .select({ number: schema.quotes.number })
              .from(schema.quotes)
              .where(and(eq(schema.quotes.workspaceId, workspaceId), inArray(schema.quotes.number, quoteNumbers))),
      ];
      const repeated = [
        ...clashes(invoiceNumbers, usedInvoices.map((row) => row.number)),
        ...clashes(quoteNumbers, usedQuotes.map((row) => row.number)),
      ];
      if (repeated.length > 0) throw new ActionError(`Estos números ya existen o están repetidos: ${repeated.slice(0, 10).join(", ")}.`);

      const book = await clientBook(tx, workspaceId);
      for (const client of clients) book.idOf(client);

      const invoiceRows: (typeof schema.invoices.$inferInsert)[] = [];
      const invoiceLineRows: (typeof schema.invoiceLines.$inferInsert)[] = [];
      const paymentRows: (typeof schema.payments.$inferInsert)[] = [];
      for (const { client, lines, payment, voided, ...fields } of invoices) {
        const id = crypto.randomUUID();
        invoiceRows.push({
          id,
          workspaceId,
          clientId: book.idOf(client),
          status: voided ? "void" : "issued",
          paymentMethod: payment?.method ?? "",
          ...fields,
        });
        invoiceLineRows.push(...positioned(lines).map((line) => ({ invoiceId: id, ...line })));
        const { total } = computeInvoiceTotals({
          lines,
          taxPercent: findDocumentRate(fields.taxRateId).percent,
          irpfPercent: fields.irpfPercent,
        });
        if (payment && !voided && total > 0) paymentRows.push({ invoiceId: id, amount: total, ...payment });
      }

      const quoteRows: (typeof schema.quotes.$inferInsert)[] = [];
      const quoteLineRows: (typeof schema.quoteLines.$inferInsert)[] = [];
      for (const { client, lines, ...fields } of quotes) {
        const id = crypto.randomUUID();
        quoteRows.push({ id, workspaceId, clientId: book.idOf(client), status: "sent", ...fields });
        quoteLineRows.push(...positioned(lines).map((line) => ({ quoteId: id, ...line })));
      }

      // Clients first: invoices and quotes point to them.
      await insertAll(book.created, (rows) => tx.insert(schema.clients).values(rows));
      await insertAll(invoiceRows, (rows) => tx.insert(schema.invoices).values(rows));
      await insertAll(invoiceLineRows, (rows) => tx.insert(schema.invoiceLines).values(rows));
      await insertAll(paymentRows, (rows) => tx.insert(schema.payments).values(rows));
      await insertAll(quoteRows, (rows) => tx.insert(schema.quotes).values(rows));
      await insertAll(quoteLineRows, (rows) => tx.insert(schema.quoteLines).values(rows));
      await insertAll(expenses, (rows) => tx.insert(schema.expenses).values(rows.map((row) => ({ workspaceId, ...row }))));

      return { invoices: invoices.length, quotes: quotes.length, expenses: expenses.length, clients: book.created.length };
    });
    revalidatePath("/app", "layout");
    return summary;
  });
}

const positioned = (lines: InvoiceLine[]) => lines.map((line, position) => ({ position, ...line }));
