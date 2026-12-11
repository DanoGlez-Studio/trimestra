"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { getBillingAccess } from "@/lib/billing/access";
import { getInvoice, getToday } from "@/lib/data";
import { daysBetween } from "@/lib/jobs/schedule";
import { ActionError, fieldErrorsOf, requireWritableWorkspace, runAction, type ActionResult } from "./common";
import { isoDate } from "./schemas";
import { assertRateOfRegion, regionOf } from "./tax-rate";

/* Recurring invoices (Pro): made from an existing invoice, by the jobs in lib/jobs. */

const NO_PRO = "Las facturas recurrentes están en el plan Pro.";

const recurringInput = z
  .object({
    invoiceId: z.string().min(1).max(64),
    frequency: z.enum(["monthly", "quarterly", "yearly"]),
    firstDate: isoDate,
    endDate: isoDate.nullable(),
    mode: z.enum(["draft", "issue", "send"]),
  })
  .refine((input) => !input.endDate || input.endDate >= input.firstDate, {
    path: ["endDate"],
    message: "Tiene que ser posterior a la primera fecha.",
  });

async function requirePro() {
  const workspace = await requireWritableWorkspace();
  if (!(await getBillingAccess()).hasPro) throw new ActionError(NO_PRO);
  return workspace;
}

/** Repeats an invoice: the same client, lines and taxes, from `firstDate` on. */
export async function createRecurringInvoice(input: z.input<typeof recurringInput>): Promise<ActionResult<{ id: string }>> {
  const parsed = recurringInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(parsed.error) };
  const { invoiceId, frequency, firstDate, endDate, mode } = parsed.data;
  return runAction(async () => {
    const { workspaceId } = await requirePro();
    if (firstDate < getToday()) throw new ActionError("La primera fecha no puede ser anterior a hoy.", { firstDate: "Elige hoy o una fecha futura." });
    const invoice = await getInvoice(invoiceId);
    if (!invoice || invoice.displayStatus === "void") throw new ActionError("La factura no existe o está anulada.");
    assertRateOfRegion(await db.transaction((tx) => regionOf(tx, workspaceId)), invoice.taxRateId);
    if (mode === "send" && !invoice.client.email.trim()) {
      throw new ActionError("El cliente no tiene email. Añádelo en su ficha o elige otra opción.", { mode: "El cliente no tiene email." });
    }

    const id = crypto.randomUUID();
    await db.insert(schema.recurringInvoices).values({
      id,
      workspaceId,
      clientId: invoice.clientId,
      lines: invoice.lines,
      taxRateId: invoice.taxRateId,
      irpfPercent: invoice.irpfPercent,
      paymentMethod: invoice.paymentMethod,
      notes: invoice.notes ?? null,
      dueDays: invoice.dueDate ? Math.max(0, daysBetween(invoice.date, invoice.dueDate)) : null,
      frequency,
      dayOfMonth: Number(firstDate.slice(8, 10)),
      nextDate: firstDate,
      endDate,
      mode,
    });
    revalidatePath("/app", "layout");
    return { id };
  });
}

export async function setRecurringActive(id: string, active: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requirePro();
    const today = getToday();
    const [row] = await db
      .select({ nextDate: schema.recurringInvoices.nextDate, endDate: schema.recurringInvoices.endDate })
      .from(schema.recurringInvoices)
      .where(and(eq(schema.recurringInvoices.id, id), eq(schema.recurringInvoices.workspaceId, workspaceId)));
    if (!row) throw new ActionError("La factura recurrente no existe.");
    if (active && row.endDate && row.endDate < today) throw new ActionError("Ya ha pasado su fecha de fin.");
    await db
      .update(schema.recurringInvoices)
      // Resuming does not make the ones that were missed while it was paused.
      .set({ active, lastError: null, ...(active && row.nextDate < today ? { nextDate: today } : {}) })
      .where(and(eq(schema.recurringInvoices.id, id), eq(schema.recurringInvoices.workspaceId, workspaceId)));
    revalidatePath("/app", "layout");
    return undefined;
  });
}

/** Stops it for good. The invoices already made stay. */
export async function deleteRecurringInvoice(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .delete(schema.recurringInvoices)
      .where(and(eq(schema.recurringInvoices.id, id), eq(schema.recurringInvoices.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("La factura recurrente no existe.");
    revalidatePath("/app", "layout");
    return undefined;
  });
}

const reminderInput = z.object({
  enabled: z.boolean(),
  before: z.number().int().min(0, "Entre 0 y 30 días.").max(30, "Entre 0 y 30 días."),
  after: z.number().int().min(1, "Entre 1 y 60 días.").max(60, "Entre 1 y 60 días."),
});

/** Payment reminders to clients. Turning them on only affects invoices due from today. */
export async function saveReminderSettings(input: z.input<typeof reminderInput>): Promise<ActionResult> {
  const parsed = reminderInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(parsed.error) };
  const { enabled, before, after } = parsed.data;
  return runAction(async () => {
    const { workspaceId } = enabled ? await requirePro() : await requireWritableWorkspace();
    const [current] = await db
      .select({ since: schema.workspaces.remindersSince })
      .from(schema.workspaces)
      .where(eq(schema.workspaces.id, workspaceId));
    await db
      .update(schema.workspaces)
      .set({
        remindersSince: enabled ? (current.since ?? getToday()) : null,
        reminderDaysBefore: before,
        reminderDaysAfter: after,
      })
      .where(eq(schema.workspaces.id, workspaceId));
    revalidatePath("/app", "layout");
    return undefined;
  });
}
