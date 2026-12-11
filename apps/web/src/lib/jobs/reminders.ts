import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { billingAccessOf } from "@/lib/billing/access";
import { invoicesOf, profileOf, type InvoiceView } from "@/lib/data";
import { activeTemplatesOf } from "@/lib/data/templates";
import { sendEmail } from "@/lib/email";
import { invoiceOverdueEmail, invoiceReminderEmail } from "@/lib/emails/templates";
import { invoicePdfFilename, renderInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { createPortalLink } from "@/lib/portal/links";
import { daysFrom, PORTAL_LINK_DAYS } from "@/lib/portal/tokens";
import { daysBetween, reminderDue, type ReminderKind } from "./schedule";

type Kind = ReminderKind;

/**
 * Emails clients about invoices about to fall due and overdue ones, once each,
 * for the workspaces with reminders on. The row in `invoice_reminders` is
 * written first, so a reminder is never sent twice.
 */
export async function sendReminders(today: string): Promise<number> {
  const workspaces = await db
    .select({
      id: schema.workspaces.id,
      since: schema.workspaces.remindersSince,
      before: schema.workspaces.reminderDaysBefore,
      after: schema.workspaces.reminderDaysAfter,
    })
    .from(schema.workspaces)
    .where(and(isNotNull(schema.workspaces.remindersSince), eq(schema.workspaces.isDemo, false)));

  let sent = 0;
  for (const workspace of workspaces) {
    if (!(await billingAccessOf(workspace.id)).hasPro) continue;
    const settings = { since: workspace.since!, before: workspace.before, after: workspace.after };
    const invoices = await invoicesOf(workspace.id);
    for (const invoice of invoices) {
      const kind = reminderDue(invoice, today, settings);
      if (!kind) continue;
      const [claimed] = await db.insert(schema.invoiceReminders).ignore().values({ invoiceId: invoice.id, kind });
      if (claimed.affectedRows === 0) continue;
      try {
        await remind(workspace.id, invoice, kind, today);
        sent++;
      } catch (error) {
        console.error("[reminders]", invoice.id, error);
      }
    }
  }
  return sent;
}

async function remind(workspaceId: string, invoice: InvoiceView, kind: Kind, today: string) {
  const [profile, templates] = await Promise.all([profileOf(workspaceId), activeTemplatesOf(workspaceId)]);
  const url = await createPortalLink(workspaceId, invoice.clientId, daysFrom(new Date(), PORTAL_LINK_DAYS.invoiceEmail));
  const dueDate = invoice.dueDate!;
  let message;
  let attachments: { filename: string; content: Uint8Array; contentType: string }[] = [];
  if (kind === "before") {
    const pdf = await renderInvoicePdf(invoice, profile, templates.invoice, templates.logo);
    const filename = invoicePdfFilename(invoice);
    attachments = [{ filename, content: pdf, contentType: "application/pdf" }];
    message = invoiceReminderEmail(profile, {
      number: invoice.number,
      clientName: invoice.client.name,
      dueDate,
      daysLeft: daysBetween(today, dueDate),
      due: invoice.due,
      payUrl: url,
      pdf: { name: filename, bytes: pdf.byteLength },
    });
  } else {
    message = invoiceOverdueEmail(profile, {
      number: invoice.number,
      clientName: invoice.client.name,
      dueDate,
      daysLate: daysBetween(dueDate, today),
      due: invoice.due,
      payUrl: url,
    });
  }
  await sendEmail({ to: invoice.client.email, replyTo: profile.email || undefined, ...message, attachments });
}
