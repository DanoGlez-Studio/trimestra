import "server-only";
import { and, eq, lte } from "drizzle-orm";
import { isRateOfRegion, type InvoiceLine } from "@trimestra/core";
import { db, schema } from "@/db";
import { regionOf } from "@/lib/actions/tax-rate";
import { billingAccessOf } from "@/lib/billing/access";
import { assignNumber } from "@/lib/invoices/numbering";
import { emailInvoice } from "@/lib/invoices/send";
import { addDays, dueOccurrence } from "./schedule";

/**
 * Makes the recurring invoices that are due. Each one is claimed by moving its
 * next date inside the same transaction that creates the invoice, so two
 * servers, or two runs, never make it twice.
 */
export async function runRecurringInvoices(today: string): Promise<number> {
  const due = await db
    .select({ id: schema.recurringInvoices.id, workspaceId: schema.recurringInvoices.workspaceId })
    .from(schema.recurringInvoices)
    .where(and(eq(schema.recurringInvoices.active, true), lte(schema.recurringInvoices.nextDate, today)))
    .limit(200);

  let made = 0;
  for (const { id, workspaceId } of due) {
    // Without Pro it waits; when Pro comes back, only the latest one is made.
    if (!(await billingAccessOf(workspaceId)).hasPro) continue;
    try {
      const created = await makeOne(id, today);
      if (!created) continue;
      made++;
      if (created.send) {
        try {
          await emailInvoice(workspaceId, created.invoiceId);
        } catch (error) {
          await note(id, error instanceof Error ? error.message : "No se pudo enviar por email.");
        }
      }
    } catch (error) {
      console.error("[recurring]", id, error);
      await note(id, "No se pudo crear la factura. Revisa el cliente y el impuesto.");
    }
  }
  return made;
}

async function note(id: string, message: string) {
  await db.update(schema.recurringInvoices).set({ lastError: message.slice(0, 255) }).where(eq(schema.recurringInvoices.id, id));
}

async function makeOne(id: string, today: string): Promise<{ invoiceId: string; send: boolean } | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(schema.recurringInvoices).where(eq(schema.recurringInvoices.id, id)).for("update");
    const occurrence = row?.active ? dueOccurrence(row.nextDate, today, row.frequency, row.dayOfMonth) : null;
    if (!row || !occurrence) return null;
    if (row.endDate && occurrence.date > row.endDate) {
      await tx.update(schema.recurringInvoices).set({ active: false }).where(eq(schema.recurringInvoices.id, id));
      return null;
    }

    const invoiceId = crypto.randomUUID();
    // After a change of tax region it is left as a draft: the tax has to be reviewed.
    const sameRegion = isRateOfRegion(await regionOf(tx, row.workspaceId), row.taxRateId);
    const issue = row.mode !== "draft" && sameRegion;
    await tx.insert(schema.invoices).values({
      id: invoiceId,
      workspaceId: row.workspaceId,
      clientId: row.clientId,
      number: issue ? await assignNumber(tx, row.workspaceId, occurrence.date) : null,
      date: occurrence.date,
      dueDate: row.dueDays === null ? null : addDays(occurrence.date, row.dueDays),
      status: issue ? "issued" : "draft",
      taxRateId: row.taxRateId,
      irpfPercent: row.irpfPercent,
      paymentMethod: row.paymentMethod,
      notes: row.notes,
    });
    const lines = row.lines as InvoiceLine[];
    await tx.insert(schema.invoiceLines).values(lines.map((line, position) => ({ invoiceId, position, ...line })));

    const finished = row.endDate !== null && occurrence.following > row.endDate;
    await tx
      .update(schema.recurringInvoices)
      .set({
        nextDate: occurrence.following,
        lastInvoiceId: invoiceId,
        lastError: sameRegion ? null : "Se ha guardado como borrador: lleva el impuesto de tu región anterior.",
        active: !finished,
      })
      .where(eq(schema.recurringInvoices.id, id));
    return { invoiceId, send: row.mode === "send" && issue };
  });
}
