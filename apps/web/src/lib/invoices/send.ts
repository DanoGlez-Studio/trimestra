import "server-only";
import { ActionError } from "@/lib/actions/common";
import { billingAccessOf } from "@/lib/billing/access";
import { invoicesOf, profileOf } from "@/lib/data";
import { activeTemplatesOf } from "@/lib/data/templates";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { invoiceEmail } from "@/lib/emails/templates";
import { invoicePdfFilename, renderInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { createPortalLink } from "@/lib/portal/links";
import { daysFrom, PORTAL_LINK_DAYS } from "@/lib/portal/tokens";

/**
 * Emails an issued invoice of a workspace to its client, with the PDF and, with
 * Pro, a way into the portal. Used by the web and by recurring invoices.
 */
export async function emailInvoice(workspaceId: string, invoiceId: string): Promise<{ to: string; delivered: boolean }> {
  const [invoices, profile, templates, access] = await Promise.all([
    invoicesOf(workspaceId),
    profileOf(workspaceId),
    activeTemplatesOf(workspaceId),
    billingAccessOf(workspaceId),
  ]);
  const invoice = invoices.find((item) => item.id === invoiceId);
  if (!invoice) throw new ActionError("La factura no existe.");
  if (invoice.displayStatus === "draft" || invoice.displayStatus === "void") {
    throw new ActionError("Solo se envían facturas emitidas.");
  }
  const to = invoice.client.email.trim();
  if (!to) throw new ActionError("El cliente no tiene email. Añádelo en su ficha.");

  const pdf = await renderInvoicePdf(invoice, profile, templates.invoice, templates.logo);
  const filename = invoicePdfFilename(invoice);
  const portalUrl = access.hasPro
    ? await createPortalLink(workspaceId, invoice.clientId, daysFrom(new Date(), PORTAL_LINK_DAYS.invoiceEmail))
    : undefined;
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
}
