import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { DEFAULT_EXPENSE_CATEGORIES, toCents } from "@trimestra/core";
import { z } from "zod";
import type { ReceiptFields, ReceiptType } from "./files";

/** Automatic reading needs an Anthropic key; without one, receipts are only stored. */
export const canReadReceipts = () => Boolean(process.env.ANTHROPIC_API_KEY);

const CATEGORIES = DEFAULT_EXPENSE_CATEGORIES.map((c) => c.name) as [string, ...string[]];

const Extracted = z.object({
  is_receipt: z.boolean().describe("Si es un ticket, recibo o factura de un gasto."),
  supplier: z.string().nullable().describe("Nombre comercial o razón social de quien vende."),
  date: z.string().nullable().describe("Fecha de la compra, AAAA-MM-DD."),
  base: z.number().nullable().describe("Importe sin impuestos, en euros."),
  tax: z.number().nullable().describe("Importe del IVA o IGIC, en euros. 0 si no lleva."),
  total: z.number().nullable().describe("Total pagado, en euros."),
  category: z.enum(CATEGORIES).nullable(),
});

const PROMPT = `Lee este ticket o factura de un gasto de un autónomo en España y extrae sus datos.
- Si un dato no aparece o no se lee con seguridad, déjalo en null: no lo inventes.
- Fechas en formato AAAA-MM-DD. En España se escribe primero el día.
- Importes en euros, con punto decimal. Si solo aparece el total con el impuesto incluido, pon total y deja base y tax en null.
- Si hay varios tipos de IVA o IGIC, suma las bases y las cuotas.
- La categoría es la que mejor encaja con lo comprado.`;

let client: Anthropic | null = null;

/**
 * Reads a receipt with Claude. Returns null when it is not a receipt or it
 * could not be read; the person then types the data in.
 */
export async function readReceipt(bytes: Buffer, type: ReceiptType): Promise<ReceiptFields | null> {
  client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 });
  const data = bytes.toString("base64");
  const file: Anthropic.Beta.BetaContentBlockParam =
    type === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
      : { type: "image", source: { type: "base64", media_type: type, data } };

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    // A decline is retried on another model chosen by the API, inside the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Extracted) },
    messages: [{ role: "user", content: [file, { type: "text", text: PROMPT }] }],
  });
  const read = response.stop_reason === "refusal" ? null : response.parsed_output;
  if (!read?.is_receipt) return null;

  const cents = (euros: number | null) => (euros === null || !Number.isFinite(euros) || euros < 0 ? null : toCents(euros));
  let base = cents(read.base);
  let tax = cents(read.tax);
  const total = cents(read.total);
  if (base === null && total !== null) {
    base = tax === null ? total : total - tax;
    tax ??= 0;
  }
  return {
    supplier: read.supplier?.trim().slice(0, 200) || null,
    date: read.date && /^\d{4}-\d{2}-\d{2}$/.test(read.date) ? read.date : null,
    base,
    tax,
    category: read.category,
  };
}
