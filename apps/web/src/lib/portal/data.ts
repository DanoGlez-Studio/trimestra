import "server-only";
import { computeInvoiceTotals, findDocumentRate, type InvoiceTotals } from "@trimestra/core";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { billingAccessOf } from "@/lib/billing/access";
import { activeTemplatesOf } from "@/lib/data/templates";
import { clientInvoicesOf, profileOf, quotesOf, type Client, type InvoiceView, type Profile, type Quote } from "@/lib/data";
import type { PortalViewer } from "./session";

export type PortalQuote = Quote & { totals: InvoiceTotals };

export interface PortalData {
  profile: Profile;
  client: Client;
  /** Issued and voided invoices; never drafts. */
  invoices: InvoiceView[];
  /** Quotes already sent; never drafts. */
  quotes: PortalQuote[];
  /** From the freelancer's document design, when their plan includes it. */
  logo: string | null;
}

/**
 * Everything a client can see, and nothing else: every query is filtered by the
 * workspace and the client of the viewer. NULL when the client is gone or the
 * freelancer's plan no longer includes the portal.
 */
export async function getPortalData(viewer: PortalViewer): Promise<PortalData | null> {
  const [[row], access] = await Promise.all([
    db
      .select()
      .from(schema.clients)
      .where(and(eq(schema.clients.id, viewer.clientId), eq(schema.clients.workspaceId, viewer.workspaceId)))
      .limit(1),
    billingAccessOf(viewer.workspaceId),
  ]);
  if (!row || !access.canUsePortal) return null;
  const client: Client = { id: row.id, name: row.name, kind: row.kind, nif: row.nif, email: row.email, address: row.address };

  const [profile, invoices, quotes, templates] = await Promise.all([
    profileOf(viewer.workspaceId),
    clientInvoicesOf(viewer.workspaceId, client),
    quotesOf(viewer.workspaceId, client.id),
    activeTemplatesOf(viewer.workspaceId),
  ]);
  return {
    profile,
    logo: templates.logo,
    client,
    invoices: invoices.sort((a, b) => b.date.localeCompare(a.date)),
    quotes: quotes
      .filter((quote) => quote.status !== "draft")
      .map((quote) => ({
        ...quote,
        totals: computeInvoiceTotals({
          lines: quote.lines,
          taxPercent: findDocumentRate(quote.taxRateId).percent,
          irpfPercent: quote.irpfPercent,
        }),
      }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** Whether a workspace exists and its clients can use the portal: for the access page. */
export async function portalWorkspace(workspaceId: string): Promise<Profile | null> {
  if (!/^[\w-]{1,64}$/.test(workspaceId)) return null;
  const [row] = await db.select({ id: schema.workspaces.id }).from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).limit(1);
  if (!row || !(await billingAccessOf(workspaceId)).canUsePortal) return null;
  return profileOf(workspaceId);
}
