import { getInvoice, getProfile } from "@/lib/data";
import { getActiveTemplates } from "@/lib/data/templates";
import { invoicePdfFilename, renderInvoicePdf } from "@/lib/pdf/invoice-pdf";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const [invoice, profile, templates] = await Promise.all([getInvoice(id), getProfile(), getActiveTemplates()]);
  if (!invoice) {
    return new Response("Not found", { status: 404 });
  }

  const bytes = await renderInvoicePdf(invoice, profile, templates.invoice, templates.logo);
  const filename = invoicePdfFilename(invoice);
  const download = new URL(request.url).searchParams.get("download") === "1";

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
    },
  });
}
