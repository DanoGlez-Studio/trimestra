import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import { billingAccessOf, getBillingAccess } from "@/lib/billing/access";
import { DEFAULT_TEMPLATES, isValidLogo, parseTemplate, type DocumentTemplates } from "@/lib/pdf/template";
import { getCurrentWorkspace } from "@/lib/workspace";

/** The workspace's saved design, or the default one. For the editor. */
export const getSavedTemplates = cache(async (): Promise<DocumentTemplates> => templatesOf((await getCurrentWorkspace()).workspaceId));

async function templatesOf(workspaceId: string): Promise<DocumentTemplates> {
  const [row] = await db
    .select()
    .from(schema.documentTemplates)
    .where(eq(schema.documentTemplates.workspaceId, workspaceId))
    .limit(1);
  return {
    logo: row?.logo && isValidLogo(row.logo) ? row.logo : null,
    invoice: parseTemplate("invoice", row?.invoice),
    quote: parseTemplate("quote", row?.quote),
  };
}

/**
 * The design documents are printed with. Without a plan that includes it, the
 * saved one is kept but not used, so it comes back when the plan does.
 */
export async function getActiveTemplates(): Promise<DocumentTemplates> {
  const { canCustomizeDocuments } = await getBillingAccess();
  return canCustomizeDocuments ? getSavedTemplates() : { logo: null, ...DEFAULT_TEMPLATES };
}

/** The same, for the workspace of a client in the portal. */
export async function activeTemplatesOf(workspaceId: string): Promise<DocumentTemplates> {
  const { canCustomizeDocuments } = await billingAccessOf(workspaceId);
  return canCustomizeDocuments ? templatesOf(workspaceId) : { logo: null, ...DEFAULT_TEMPLATES };
}
