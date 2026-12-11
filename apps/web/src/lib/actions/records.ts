"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { ActionError, fieldErrorsOf, requireOwner, requireWritableWorkspace, runAction, type ActionResult } from "./common";
import { nextInvoiceNumber } from "./invoice-number";
import {
  clientInput,
  expenseInput,
  onboardingInput,
  profileInput,
  quoteInput,
  type ClientInput,
  type ExpenseInput,
  type OnboardingInput,
  type ProfileInput,
  type QuoteInput,
} from "./schemas";
import { assertRateOfRegion, regionOf } from "./tax-rate";

/* Clients, expenses, quotes and the workspace's fiscal profile. */

function invalid(error: Parameters<typeof fieldErrorsOf>[0]): ActionResult<never> {
  return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(error) };
}

const refreshApp = () => revalidatePath("/app", "layout");

/* ------------------------------ Clients ------------------------------ */

export async function createClient(input: ClientInput): Promise<ActionResult<{ id: string }>> {
  const parsed = clientInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const id = crypto.randomUUID();
    await db.insert(schema.clients).values({ id, workspaceId, ...parsed.data });
    refreshApp();
    return { id };
  });
}

export async function updateClient(id: string, input: ClientInput): Promise<ActionResult<{ id: string }>> {
  const parsed = clientInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .update(schema.clients)
      .set(parsed.data)
      .where(and(eq(schema.clients.id, id), eq(schema.clients.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("El cliente no existe.");
    refreshApp();
    return { id };
  });
}

/* ------------------------------ Expenses ----------------------------- */

export async function createExpense(input: ExpenseInput, receiptId?: string): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(schema.expenses).values({ id, workspaceId, ...parsed.data, missingReceipt: false });
      if (receiptId) await attachReceipt(tx, workspaceId, receiptId, id);
    });
    refreshApp();
    return { id };
  });
}

/** Adds a receipt uploaded before to an expense that has none. */
export async function attachReceiptToExpense(expenseId: string, receiptId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    await db.transaction(async (tx) => {
      const [expense] = await tx
        .select({ id: schema.expenses.id })
        .from(schema.expenses)
        .where(and(eq(schema.expenses.id, expenseId), eq(schema.expenses.workspaceId, workspaceId)));
      if (!expense) throw new ActionError("El gasto no existe.");
      await tx.delete(schema.expenseReceipts).where(eq(schema.expenseReceipts.expenseId, expenseId));
      await attachReceipt(tx, workspaceId, receiptId, expenseId);
      await tx.update(schema.expenses).set({ missingReceipt: false }).where(eq(schema.expenses.id, expenseId));
    });
    refreshApp();
    return undefined;
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function attachReceipt(tx: Tx, workspaceId: string, receiptId: string, expenseId: string) {
  const [result] = await tx
    .update(schema.expenseReceipts)
    .set({ expenseId })
    .where(
      and(
        eq(schema.expenseReceipts.id, receiptId),
        eq(schema.expenseReceipts.workspaceId, workspaceId),
        isNull(schema.expenseReceipts.expenseId),
      ),
    );
  if (result.affectedRows === 0) throw new ActionError("No encontramos el justificante. Súbelo de nuevo.");
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .update(schema.expenses)
      .set(parsed.data)
      .where(and(eq(schema.expenses.id, id), eq(schema.expenses.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("El gasto no existe.");
    refreshApp();
    return { id };
  });
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .delete(schema.expenses)
      .where(and(eq(schema.expenses.id, id), eq(schema.expenses.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("El gasto no existe.");
    refreshApp();
    return undefined;
  });
}

/* ------------------------------- Quotes ------------------------------ */

export async function createQuote(input: QuoteInput): Promise<ActionResult<{ id: string; number: string }>> {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const id = crypto.randomUUID();
    const number = await db.transaction(async (tx) => {
      const [client] = await tx
        .select({ id: schema.clients.id })
        .from(schema.clients)
        .where(and(eq(schema.clients.id, parsed.data.clientId), eq(schema.clients.workspaceId, workspaceId)));
      if (!client) throw new ActionError("El cliente no existe.");
      assertRateOfRegion(await regionOf(tx, workspaceId), parsed.data.taxRateId);
      const existing = await tx
        .select({ number: schema.quotes.number })
        .from(schema.quotes)
        .where(eq(schema.quotes.workspaceId, workspaceId))
        .for("update");
      const year = Number(parsed.data.date.slice(0, 4));
      const assigned = `P-${nextInvoiceNumber(
        existing.map((q) => q.number.replace(/^P-/, "")),
        year,
      )}`;
      const { lines, ...fields } = parsed.data;
      await tx.insert(schema.quotes).values({ id, workspaceId, number: assigned, status: "draft", ...fields });
      await tx.insert(schema.quoteLines).values(lines.map((l, position) => ({ quoteId: id, position, ...l })));
      return assigned;
    });
    refreshApp();
    return { id, number };
  });
}

export async function setQuoteStatus(
  id: string,
  status: "sent" | "accepted" | "rejected",
): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .update(schema.quotes)
      .set({ status })
      .where(and(eq(schema.quotes.id, id), eq(schema.quotes.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("El presupuesto no existe.");
    refreshApp();
    return undefined;
  });
}

/**
 * Turns an accepted quote into a draft invoice with the same client, lines and
 * tax. If the region changed since, the tax is reviewed before issuing.
 */
export async function convertQuoteToInvoice(id: string, today: string): Promise<ActionResult<{ invoiceId: string }>> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const invoiceId = crypto.randomUUID();
    await db.transaction(async (tx) => {
      const [quote] = await tx
        .select()
        .from(schema.quotes)
        .where(and(eq(schema.quotes.id, id), eq(schema.quotes.workspaceId, workspaceId)))
        .for("update");
      if (!quote) throw new ActionError("El presupuesto no existe.");
      if (quote.status !== "accepted") throw new ActionError("Solo se convierten presupuestos aceptados.");
      if (quote.convertedInvoiceId) throw new ActionError("Este presupuesto ya se convirtió en factura.");
      const lines = await tx
        .select()
        .from(schema.quoteLines)
        .where(eq(schema.quoteLines.quoteId, id))
        .orderBy(schema.quoteLines.position);
      await tx.insert(schema.invoices).values({
        id: invoiceId,
        workspaceId,
        clientId: quote.clientId,
        number: null,
        date: today,
        dueDate: null,
        status: "draft",
        taxRateId: quote.taxRateId,
        irpfPercent: quote.irpfPercent,
        paymentMethod: "Transferencia",
        notes: `Según presupuesto ${quote.number}.`,
      });
      await tx.insert(schema.invoiceLines).values(
        lines.map(({ description, quantity, unitPrice }, position) => ({ invoiceId, position, description, quantity, unitPrice })),
      );
      await tx.update(schema.quotes).set({ convertedInvoiceId: invoiceId }).where(eq(schema.quotes.id, id));
    });
    refreshApp();
    return { invoiceId };
  });
}

/* --------------------------- Fiscal profile -------------------------- */

/** Fiscal data collected right after signing up, before choosing a plan. */
export async function saveOnboarding(input: OnboardingInput): Promise<ActionResult> {
  const parsed = onboardingInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireOwner();
    await db
      .update(schema.workspaces)
      .set({ ...parsed.data, firstInvoiceNumber: parsed.data.firstInvoiceNumber || null })
      .where(eq(schema.workspaces.id, workspaceId));
    refreshApp();
    return undefined;
  });
}

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireOwner();
    await db.update(schema.workspaces).set(parsed.data).where(eq(schema.workspaces.id, workspaceId));
    refreshApp();
    return undefined;
  });
}
