import { activeTemplatesOf } from "@/lib/data/templates";
import { quotePdfFilename, renderQuotePdf } from "@/lib/pdf/quote-pdf";
import { getPortalData } from "@/lib/portal/data";
import { getPortalViewer } from "@/lib/portal/session";

/** A quote's PDF for the client it belongs to. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const viewer = await getPortalViewer(url.searchParams.get("cliente") ?? undefined);
  const data = viewer && (await getPortalData(viewer));
  const quote = data?.quotes.find((item) => item.id === id);
  if (!viewer || !data || !quote) return new Response("Not found", { status: 404 });

  const templates = await activeTemplatesOf(viewer.workspaceId);
  const bytes = await renderQuotePdf(quote, data.client, data.profile, templates.quote, templates.logo);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${url.searchParams.get("download") === "1" ? "attachment" : "inline"}; filename="${quotePdfFilename(quote)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
