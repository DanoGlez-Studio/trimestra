import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentWorkspace } from "@/lib/workspace";

/** The receipt of an expense of the current workspace. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspaceId } = await getCurrentWorkspace();
  const [receipt] = await db
    .select()
    .from(schema.expenseReceipts)
    .where(and(eq(schema.expenseReceipts.expenseId, id), eq(schema.expenseReceipts.workspaceId, workspaceId)))
    .limit(1);
  if (!receipt) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(receipt.data), {
    headers: {
      "Content-Type": receipt.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(receipt.filename)}"`,
      "Cache-Control": "private, no-store",
      // A stored file is shown, never run.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
