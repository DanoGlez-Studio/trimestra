"use server";

import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { getBillingAccess } from "@/lib/billing/access";
import { getProfile } from "@/lib/data";
import { renderSamplePdf } from "@/lib/pdf/sample";
import { DOCUMENT_KINDS, enforceLegalFields, templatesInput, type DocumentTemplates } from "@/lib/pdf/template";
import { ActionError, fieldErrorsOf, requireWritableWorkspace, runAction, type ActionResult } from "./common";

/** Saves the design of invoices and quotes. Field errors use paths such as `invoice.labels.price`. */
export async function saveDocumentTemplates(input: DocumentTemplates): Promise<ActionResult> {
  const parsed = templatesInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    if (!(await getBillingAccess()).canCustomizeDocuments) {
      throw new ActionError("Personalizar tus documentos está incluido en el plan Pro.");
    }
    const values = {
      logo: parsed.data.logo,
      invoice: enforceLegalFields("invoice", parsed.data.invoice),
      quote: enforceLegalFields("quote", parsed.data.quote),
    };

    // A damaged image would break every PDF of the workspace: try it before saving.
    const profile = await getProfile();
    try {
      for (const kind of DOCUMENT_KINDS) await renderSamplePdf(kind, values[kind], values.logo, profile);
    } catch (error) {
      console.error("[templates]", error);
      throw new ActionError("No hemos podido crear el PDF con este diseño. Prueba con otro logo.");
    }

    await db
      .insert(schema.documentTemplates)
      .values({ workspaceId, ...values })
      .onDuplicateKeyUpdate({ set: { ...values, updatedAt: new Date() } });
    revalidatePath("/app", "layout");
    return undefined;
  });
}
