"use server";

import { computeInvoiceTotals, findDocumentRate } from "@trimestra/core";
import { and, eq, like, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { ActionError, fieldErrorsOf, requireWritableWorkspace, runAction, type ActionResult } from "./common";
import { nextInvoiceNumber } from "./invoice-number";
import { invoiceInput, paymentInput, type InvoiceInput, type PaymentInput } from "./schemas";
import { assertDraftCanBeIssued, assertRateOfRegion, regionOf } from "./tax-rate";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function assertClientInWorkspace(tx: Tx, clientId: string, workspaceId: string) {
  const [client] = await tx
    .select({ id: schema.clients.id })
    .from(schema.clients)
    .where(and(eq(schema.clients.id, clientId), eq(schema.clients.workspaceId, workspaceId)))
    .limit(1);
  if (!client) throw new ActionError("El cliente no existe.");
}

/** Loads an invoice of the current workspace, locked for update. */
async function lockInvoice(tx: Tx, invoiceId: string, workspaceId: string) {
  const [invoice] = await tx
    .select()
    .from(schema.invoices)
    .where(and(eq(schema.invoices.id, invoiceId), eq(schema.invoices.workspaceId, workspaceId)))
    .for("update")
    .limit(1);
  if (!invoice) throw new ActionError("La factura no existe.");
  return invoice;
}

async function replaceLines(tx: Tx, invoiceId: string, lines: InvoiceInput["lines"]) {
  await tx.delete(schema.invoiceLines).where(eq(schema.invoiceLines.invoiceId, invoiceId));
  await tx.insert(schema.invoiceLines).values(lines.map((l, position) => ({ invoiceId, position, ...l })));
}

function invalid(error: Parameters<typeof fieldErrorsOf>[0]): ActionResult<never> {
  return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(error) };
}

function refreshInvoices(id?: string) {
  revalidatePath("/app", "layout");
  if (id) revalidatePath(`/app/facturas/${id}`);
}

/**
 * Assigns the next number of the yearly series. Locks the workspace's
 * invoices of that year so two invoices issued at once never get the same
 * number (the unique index is the final guarantee).
 */
async function assignNumber(tx: Tx, workspaceId: string, date: string): Promise<string> {
  const year = Number(date.slice(0, 4));
  const suffix = `-${String(year % 100).padStart(2, "0")}`;
  const rows = await tx
    .select({ number: schema.invoices.number })
    .from(schema.invoices)
    .where(and(eq(schema.invoices.workspaceId, workspaceId), like(schema.invoices.number, `%${suffix}`)))
    .for("update");
  const [workspace] = await tx
    .select({ first: schema.workspaces.firstInvoiceNumber })
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, workspaceId));
  return nextInvoiceNumber(
    rows.map((r) => r.number),
    year,
    workspace.first,
  );
}

/** Creates an invoice as a draft (no number yet), or issues it directly. */
export async function createInvoice(input: InvoiceInput, options: { issue: boolean }): Promise<ActionResult<{ id: string }>> {
  const parsed = invoiceInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await assertClientInWorkspace(tx, parsed.data.clientId, workspaceId);
      assertRateOfRegion(await regionOf(tx, workspaceId), parsed.data.taxRateId);
      const number = options.issue ? await assignNumber(tx, workspaceId, parsed.data.date) : null;
      const { lines, ...fields } = parsed.data;
      await tx.insert(schema.invoices).values({
        id,
        workspaceId,
        ...fields,
        number,
        status: options.issue ? "issued" : "draft",
      });
      await replaceLines(tx, id, lines);
    });
    refreshInvoices(id);
    return { id };
  });
}

/** Edits a draft. Issued invoices cannot be edited: they are corrected with a rectifying invoice. */
export async function updateDraftInvoice(id: string, input: InvoiceInput): Promise<ActionResult<{ id: string }>> {
  const parsed = invoiceInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    await db.transaction(async (tx) => {
      const invoice = await lockInvoice(tx, id, workspaceId);
      if (invoice.status !== "draft") throw new ActionError("Una factura emitida no se puede editar. Crea una rectificativa.");
      await assertClientInWorkspace(tx, parsed.data.clientId, workspaceId);
      assertRateOfRegion(await regionOf(tx, workspaceId), parsed.data.taxRateId);
      const { lines, ...fields } = parsed.data;
      await tx.update(schema.invoices).set(fields).where(eq(schema.invoices.id, id));
      await replaceLines(tx, id, lines);
    });
    refreshInvoices(id);
    return { id };
  });
}

/** Issues a draft: assigns its number and freezes it. */
export async function issueInvoice(id: string): Promise<ActionResult<{ number: string }>> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const number = await db.transaction(async (tx) => {
      const invoice = await lockInvoice(tx, id, workspaceId);
      if (invoice.status !== "draft") throw new ActionError("La factura ya está emitida.");
      assertDraftCanBeIssued(await regionOf(tx, workspaceId), invoice.taxRateId);
      const assigned = await assignNumber(tx, workspaceId, invoice.date);
      await tx.update(schema.invoices).set({ number: assigned, status: "issued" }).where(eq(schema.invoices.id, id));
      return assigned;
    });
    refreshInvoices(id);
    return { number };
  });
}

/** Voids an issued invoice (it keeps its number). Drafts are deleted instead. */
export async function voidInvoice(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    await db.transaction(async (tx) => {
      const invoice = await lockInvoice(tx, id, workspaceId);
      if (invoice.status === "draft") {
        // A deleted draft frees the quote it came from, so it can be converted again.
        await tx
          .update(schema.quotes)
          .set({ convertedInvoiceId: null })
          .where(and(eq(schema.quotes.workspaceId, workspaceId), eq(schema.quotes.convertedInvoiceId, id)));
        await tx.delete(schema.invoices).where(eq(schema.invoices.id, id));
      } else {
        await tx.update(schema.invoices).set({ status: "void" }).where(eq(schema.invoices.id, id));
      }
    });
    refreshInvoices(id);
    return undefined;
  });
}

/** Copies an invoice into a new draft dated today. A tax of another region is kept, and reviewed before issuing. */
export async function duplicateInvoice(id: string, today: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const newId = crypto.randomUUID();
    await db.transaction(async (tx) => {
      const invoice = await lockInvoice(tx, id, workspaceId);
      const lines = await tx
        .select()
        .from(schema.invoiceLines)
        .where(eq(schema.invoiceLines.invoiceId, id))
        .orderBy(schema.invoiceLines.position);
      await tx.insert(schema.invoices).values({
        id: newId,
        workspaceId,
        clientId: invoice.clientId,
        number: null,
        date: today,
        dueDate: null,
        status: "draft",
        taxRateId: invoice.taxRateId,
        irpfPercent: invoice.irpfPercent,
        paymentMethod: invoice.paymentMethod,
        notes: invoice.notes,
      });
      await replaceLines(
        tx,
        newId,
        lines.map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice })),
      );
    });
    refreshInvoices();
    return { id: newId };
  });
}

/** Records a (possibly partial) payment. It cannot exceed the amount still due. */
export async function registerPayment(input: PaymentInput): Promise<ActionResult<{ id: string }>> {
  const parsed = paymentInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      const invoice = await lockInvoice(tx, parsed.data.invoiceId, workspaceId);
      if (invoice.status === "draft" || invoice.status === "void") {
        throw new ActionError("Solo se registran cobros en facturas emitidas.");
      }
      const lines = await tx.select().from(schema.invoiceLines).where(eq(schema.invoiceLines.invoiceId, invoice.id));
      const { total } = computeInvoiceTotals({
        lines,
        taxPercent: findDocumentRate(invoice.taxRateId).percent,
        irpfPercent: invoice.irpfPercent,
      });
      const [{ paid }] = await tx
        .select({ paid: sql<number>`coalesce(sum(${schema.payments.amount}), 0)` })
        .from(schema.payments)
        .where(eq(schema.payments.invoiceId, invoice.id));
      if (Number(paid) + parsed.data.amount > total) {
        throw new ActionError("El cobro supera el importe pendiente de la factura.");
      }
      await tx.insert(schema.payments).values({ id, ...parsed.data });
    });
    refreshInvoices(parsed.data.invoiceId);
    return { id };
  });
}

/**
 * Emails an issued invoice to its client with the PDF attached. Replies go to
 * the workspace's email. Without SMTP configured the message is only logged.
 */
export async function sendInvoiceEmail(id: string): Promise<ActionResult<{ to: string; delivered: boolean }>> {
  return runAction(async () => {
    await requireWritableWorkspace();
    const [
      { getInvoice, getProfile },
      { renderInvoicePdf, invoicePdfFilename },
      { sendEmail, isEmailConfigured },
      { invoiceEmail },
      { getActiveTemplates },
    ] = await Promise.all([
      import("@/lib/data"),
      import("@/lib/pdf/invoice-pdf"),
      import("@/lib/email"),
      import("@/lib/emails/templates"),
      import("@/lib/data/templates"),
    ]);
    const [invoice, profile, templates] = await Promise.all([getInvoice(id), getProfile(), getActiveTemplates()]);
    if (!invoice) throw new ActionError("La factura no existe.");
    if (invoice.displayStatus === "draft" || invoice.displayStatus === "void") {
      throw new ActionError("Solo se envían facturas emitidas.");
    }
    const to = invoice.client.email.trim();
    if (!to) throw new ActionError("El cliente no tiene email. Añádelo en su ficha.");

    const pdf = await renderInvoicePdf(invoice, profile, templates.invoice, templates.logo);
    const portalUrl = await portalLinkFor(invoice.clientId);
    const filename = invoicePdfFilename(invoice);
    await sendEmail({
      to,
      replyTo: profile.email || undefined,
      ...invoiceEmail(profile, {
        number: invoice.number,
        clientName: invoice.client.name,
        date: invoice.date,
        dueDate: invoice.dueDate,
        paymentMethod: invoice.paymentMethod || undefined,
        total: invoice.totals.total,
        pdf: { name: filename, bytes: pdf.byteLength },
        portalUrl,
      }),
      attachments: [{ filename, content: pdf, contentType: "application/pdf" }],
    });
    return { to, delivered: isEmailConfigured() };
  });
}

/** A way into the portal for the client of an invoice, when the plan includes it. */
async function portalLinkFor(clientId: string): Promise<string | undefined> {
  const [{ getBillingAccess }, { createPortalLink }, { daysFrom, PORTAL_LINK_DAYS }, { getCurrentWorkspace }] = await Promise.all([
    import("@/lib/billing/access"),
    import("@/lib/portal/links"),
    import("@/lib/portal/tokens"),
    import("@/lib/workspace"),
  ]);
  if (!(await getBillingAccess()).canUsePortal) return undefined;
  const { workspaceId } = await getCurrentWorkspace();
  return createPortalLink(workspaceId, clientId, daysFrom(new Date(), PORTAL_LINK_DAYS.invoiceEmail));
}
