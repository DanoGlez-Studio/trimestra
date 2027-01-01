import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { getBillingAccess } from "@/lib/billing/access";
import { MAX_SIGNED_FILE_MB } from "@/lib/contracts/fields";
import { sniffReceiptType } from "@/lib/receipts/files";
import { getCurrentWorkspace } from "@/lib/workspace";

const reply = (body: { ok?: true; error?: string }, status = 200) => Response.json(body, { status });

/** The signed copy of a contract of the current workspace. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspaceId } = await getCurrentWorkspace();
  const [file] = await db
    .select()
    .from(schema.contractFiles)
    .where(and(eq(schema.contractFiles.contractId, id), eq(schema.contractFiles.workspaceId, workspaceId)))
    .limit(1);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.filename)}"`,
      "Cache-Control": "private, no-store",
      // A stored file is shown, never run.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Saves the signed copy (a PDF or a photo) and marks the contract as signed.
 * A route and not a server action because of the size of the file.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workspace = await getCurrentWorkspace();
  if (workspace.demo) return reply({ error: "En la demo no se guardan archivos." }, 403);
  if (workspace.role === "viewer" || workspace.agent) return reply({ error: "Tu acceso a este espacio es de solo lectura." }, 403);
  if (!(await getBillingAccess()).canWrite) {
    return reply({ error: "Necesitas una suscripción activa para guardar cambios. Puedes activarla en Plan y facturación." }, 403);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return reply({ error: "Elige el PDF o la foto del contrato firmado." }, 400);
  if (file.size > MAX_SIGNED_FILE_MB * 1024 * 1024) return reply({ error: `El archivo ocupa más de ${MAX_SIGNED_FILE_MB} MB.` }, 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniffReceiptType(bytes);
  if (!type) return reply({ error: "Sube un PDF o una foto (JPG, PNG o WebP)." }, 400);

  const found = await db.transaction(async (tx) => {
    const [result] = await tx
      .update(schema.contracts)
      .set({ status: "signed", signedAt: new Date() })
      .where(and(eq(schema.contracts.id, id), eq(schema.contracts.workspaceId, workspace.workspaceId)));
    if (result.affectedRows === 0) return false;
    const values = {
      filename: file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 200) || "contrato-firmado",
      mimeType: type,
      size: bytes.byteLength,
      data: bytes,
    };
    await tx
      .insert(schema.contractFiles)
      .values({ contractId: id, workspaceId: workspace.workspaceId, ...values })
      .onDuplicateKeyUpdate({ set: { ...values, createdAt: new Date() } });
    return true;
  });
  if (!found) return reply({ error: "El contrato no existe." }, 404);
  revalidatePath("/app", "layout");
  return reply({ ok: true });
}
