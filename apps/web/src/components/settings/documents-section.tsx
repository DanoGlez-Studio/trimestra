import { getBillingAccess } from "@/lib/billing/access";
import { getSavedTemplates } from "@/lib/data/templates";
import { TemplateEditor } from "./template-editor";

/** Design of the invoice and quote PDFs. Everybody can try it; saving needs a plan that includes it. */
export async function DocumentsSection({ demo }: { demo: boolean }) {
  const [templates, access] = await Promise.all([getSavedTemplates(), getBillingAccess()]);
  return <TemplateEditor initial={templates} demo={demo} locked={!access.canCustomizeDocuments} />;
}
