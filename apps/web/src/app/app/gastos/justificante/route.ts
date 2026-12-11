import { db, schema } from "@/db";
import { getBillingAccess } from "@/lib/billing/access";
import { MAX_RECEIPT_MB, sniffReceiptType, type ReceiptFields } from "@/lib/receipts/files";
import { canReadReceipts, readReceipt } from "@/lib/receipts/read";
import { readingsLeft } from "@/lib/receipts/store";
import { getCurrentWorkspace } from "@/lib/workspace";

export interface ReceiptUpload {
  receiptId?: string;
  fields?: ReceiptFields | null;
  /** Shown to the person: why nothing was read, for example. */
  notice?: string;
  error?: string;
}

const reply = (body: ReceiptUpload, status = 200) => Response.json(body, { status });

/**
 * Saves the photo or PDF of a receipt and, when possible, reads it. The upload
 * is attached to the expense when the expense is saved.
 */
export async function POST(request: Request) {
  const workspace = await getCurrentWorkspace();
  if (workspace.demo) return reply({ error: "En la demo no se guardan justificantes." }, 403);
  if (workspace.role === "viewer" || workspace.agent) return reply({ error: "Tu acceso a este espacio es de solo lectura." }, 403);
  const access = await getBillingAccess();
  if (!access.canWrite || !access.hasPro) return reply({ error: "Guardar justificantes está en el plan Pro." }, 403);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return reply({ error: "Elige una foto o un PDF." }, 400);
  if (file.size > MAX_RECEIPT_MB * 1024 * 1024) return reply({ error: `El archivo ocupa más de ${MAX_RECEIPT_MB} MB.` }, 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniffReceiptType(bytes);
  if (!type) return reply({ error: "Sube una foto (JPG, PNG o WebP) o un PDF." }, 400);

  const receiptId = crypto.randomUUID();
  const read = canReadReceipts() && (await readingsLeft(workspace.workspaceId)) > 0;
  let fields: ReceiptFields | null = null;
  let notice: string | undefined;
  if (!canReadReceipts()) notice = "Justificante guardado. Escribe los datos del gasto.";
  else if (!read) notice = "Has llegado a las lecturas automáticas de este mes. El justificante se guarda igual: escribe los datos.";
  else {
    try {
      fields = await readReceipt(bytes, type);
      if (!fields) notice = "No parece un ticket o no se lee bien. El justificante se guarda igual: escribe los datos.";
    } catch (error) {
      console.error("[receipts] reading failed", error);
      notice = "No hemos podido leerlo ahora. El justificante se guarda igual: escribe los datos.";
    }
  }

  await db.insert(schema.expenseReceipts).values({
    id: receiptId,
    workspaceId: workspace.workspaceId,
    filename: file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 200) || "justificante",
    mimeType: type,
    size: bytes.byteLength,
    data: bytes,
    readAt: read ? new Date() : null,
  });
  return reply({ receiptId, fields, notice });
}
