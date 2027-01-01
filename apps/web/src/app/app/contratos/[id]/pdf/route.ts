import { contractPdf } from "@/lib/contracts/send";
import { getClient, getProfile } from "@/lib/data";
import { getContract } from "@/lib/data/contracts";
import { contractPdfFilename } from "@/lib/pdf/contract-pdf";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [contract, profile] = await Promise.all([getContract(id), getProfile()]);
  const client = contract && (await getClient(contract.clientId));
  if (!contract || !client) return new Response("Not found", { status: 404 });

  const bytes = await contractPdf(contract, client, profile);
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${contractPdfFilename(client.name)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
