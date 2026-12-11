import { activeTemplatesOf } from "@/lib/data/templates";
import { invoicePdfFilename, renderInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { getPortalData } from "@/lib/portal/data";
import { getPortalViewer } from "@/lib/portal/session";

/** An invoice's PDF for the client it belongs to. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const viewer = await getPortalViewer(url.searchParams.get("cliente") ?? undefined);
  const data = viewer && (await getPortalData(viewer));
  const invoice = data?.invoices.find((item) => item.id === id);
  if (!viewer || !data || !invoice) return new Response("Not found", { status: 404 });

  const templates = await activeTemplatesOf(viewer.workspaceId);
  const bytes = await renderInvoicePdf(invoice, data.profile, templates.invoice, templates.logo);
  return pdfResponse(bytes, invoicePdfFilename(invoice), url.searchParams.get("download") === "1");
}

function pdfResponse(bytes: Uint8Array, filename: string, download: boolean) {
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
