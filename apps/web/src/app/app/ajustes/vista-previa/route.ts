import { z } from "zod";
import { getProfile } from "@/lib/data";
import { renderSamplePdf } from "@/lib/pdf/sample";
import { DOCUMENT_KINDS, templatesInput } from "@/lib/pdf/template";

const previewInput = z.object({
  kind: z.enum(DOCUMENT_KINDS),
  template: templatesInput.shape.invoice,
  logo: templatesInput.shape.logo,
});

/**
 * PDF of a sample document with the design being edited, without saving it.
 * Open to every plan (and the demo), so it can be tried before paying.
 */
export async function POST(request: Request) {
  // Resolves the workspace first: without a session nothing is rendered.
  const profile = await getProfile();
  const parsed = previewInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid template", { status: 400 });

  const { kind, template, logo } = parsed.data;
  try {
    const bytes = await renderSamplePdf(kind, template, logo, profile);
    return new Response(Buffer.from(bytes), {
      headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[template preview]", error);
    return new Response("The document could not be rendered", { status: 422 });
  }
}
