import { getClient, getProfile, getQuotes } from "@/lib/data";
import { quotePdfFilename, renderQuotePdf } from "@/lib/pdf/quote-pdf";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const [quotes, profile] = await Promise.all([getQuotes(), getProfile()]);
  const quote = quotes.find((item) => item.id === id);
  if (!quote) {
    return new Response("Not found", { status: 404 });
  }

  const client = await getClient(quote.clientId);
  if (!client) {
    return new Response("Not found", { status: 404 });
  }

  const bytes = await renderQuotePdf(quote, client, profile);
  const filename = quotePdfFilename(quote);
  const download = new URL(request.url).searchParams.get("download") === "1";

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
    },
  });
}
