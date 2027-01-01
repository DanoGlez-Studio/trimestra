import { IRPF_RATES, REGIONS } from "@trimestra/core";
import { z } from "zod";
import { normalizePromoCode, PROMO_CODE_PATTERN } from "@/lib/billing/discounts";
import { fieldsOf, MAX_CONTRACT_BODY, MAX_CONTRACT_FIELDS, MAX_FIELD_LABEL, MAX_FIELD_VALUE } from "@/lib/contracts/fields";

/** Validation for every write. Amounts arrive as integer cents. */

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.");
export const cents = z.number().int("Importe no válido.").min(0, "El importe no puede ser negativo.").max(100_000_000_00);
export const text = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`);

export const clientInput = z.object({
  name: text(200).min(1, "El nombre es obligatorio."),
  kind: z.enum(["company", "individual"]),
  nif: text(20),
  email: z.union([z.literal(""), z.email("Email no válido.").max(255)]),
  address: text(255),
});

const allRateIds = new Set(Object.values(REGIONS).flatMap((r) => r.rates.map((rate) => rate.id)));

export const documentLine = z.object({
  description: text(500).min(1, "Describe el concepto."),
  quantity: z.number().positive("La cantidad debe ser mayor que 0.").max(1_000_000),
  unitPrice: cents,
});

export const documentBase = {
  clientId: z.string().min(1, "Elige un cliente."),
  date: isoDate,
  lines: z.array(documentLine).min(1, "Añade al menos un concepto.").max(200),
  taxRateId: z.string().refine((id) => allRateIds.has(id), "Tipo de impuesto no válido."),
  irpfPercent: z.number().refine((p) => (IRPF_RATES as readonly number[]).includes(p), "Retención no válida."),
};

export const invoiceInput = z.object({
  ...documentBase,
  dueDate: isoDate.nullable(),
  paymentMethod: text(100),
  notes: text(2000).optional(),
});

export const quoteInput = z.object({
  ...documentBase,
  validUntil: isoDate,
});

export const paymentInput = z.object({
  invoiceId: z.string().min(1),
  date: isoDate,
  amount: cents.min(1, "El importe debe ser mayor que 0."),
  method: text(100),
});

export const expenseInput = z.object({
  date: isoDate,
  supplier: text(200).min(1, "Indica el proveedor."),
  category: text(100).min(1, "Elige una categoría."),
  base: cents,
  tax: cents,
  deductible: z.boolean(),
  recurring: z.enum(["monthly", "yearly"]).nullable(),
});

export const profileInput = z.object({
  name: text(200).min(1, "El nombre es obligatorio."),
  nif: text(20),
  address: text(255),
  email: z.union([z.literal(""), z.email("Email no válido.").max(255)]),
  phone: text(30),
  region: z.enum(["canarias", "peninsula"]),
});

export const onboardingInput = z.object({
  name: text(200).min(1, "El nombre es obligatorio."),
  nif: text(20).length(9, "El NIF debe tener 9 caracteres."),
  address: text(255).min(1, "La dirección fiscal es obligatoria."),
  region: z.enum(["canarias", "peninsula"]),
  /** Empty: the series starts at 0001. */
  firstInvoiceNumber: z
    .string()
    .trim()
    .regex(/^(\d{4,6}-\d{2})?$/, "Escribe el número así: 0012-26."),
});

const discountFields = {
  kind: z.enum(["percent", "amount"]),
  /** A whole percentage, or cents when `kind` is `amount`. */
  value: z.number({ error: "Indica el descuento." }).int("Sin decimales.").min(1, "Debe ser mayor que 0.").max(1_000_00),
  duration: z.enum(["once", "repeating", "forever"]),
  /** Only when `duration` is `repeating`. */
  months: z.number().int().min(1, "Mínimo 1 mes.").max(36, "Máximo 36 meses.").nullable(),
};

function checkDiscount(
  { kind, value, duration, months }: { kind: string; value: number; duration: string; months: number | null },
  ctx: z.RefinementCtx,
) {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (kind === "percent" && value > 100) issue("value", "Como máximo, 100 %.");
  if (duration === "repeating" && months === null) issue("months", "Indica cuántos meses.");
}

export const discountInput = z.object(discountFields).superRefine(checkDiscount);

export const promoCodeInput = z
  .object({
    ...discountFields,
    code: z
      .string()
      .transform(normalizePromoCode)
      .pipe(z.string().regex(PROMO_CODE_PATTERN, "De 3 a 40 letras sin acentos, números o guiones.")),
    /** Null: no limit. */
    maxUses: z.number().int("Sin decimales.").min(1, "Mínimo 1 uso.").max(100_000, "Máximo 100.000 usos.").nullable(),
    startsOn: isoDate.nullable(),
    /** Last day it works. */
    endsOn: isoDate.nullable(),
    newCustomersOnly: z.boolean(),
  })
  .superRefine((input, ctx) => {
    checkDiscount(input, ctx);
    if (input.startsOn && input.endsOn && input.endsOn < input.startsOn) {
      ctx.addIssue({ code: "custom", path: ["endsOn"], message: "Debe ser igual o posterior al inicio." });
    }
  });

export type DiscountInput = z.infer<typeof discountInput>;
export type PromoCodeInput = z.infer<typeof promoCodeInput>;
export type OnboardingInput = z.infer<typeof onboardingInput>;
export type ClientInput = z.infer<typeof clientInput>;
export type InvoiceInput = z.infer<typeof invoiceInput>;
export type QuoteInput = z.infer<typeof quoteInput>;
export type PaymentInput = z.infer<typeof paymentInput>;
export type ExpenseInput = z.infer<typeof expenseInput>;
export type ProfileInput = z.infer<typeof profileInput>;

/** Days a key for an AI agent can last. Every key expires. */
export const AGENT_TOKEN_DAYS = [30, 90, 365] as const;

export const agentTokenInput = z.object({
  name: text(80).min(1, "Ponle un nombre para reconocerla."),
  scope: z.enum(["read", "write"]),
  days: z.union(AGENT_TOKEN_DAYS.map((days) => z.literal(days)), "Elige cuánto dura."),
});

export type AgentTokenInput = z.infer<typeof agentTokenInput>;

/** The text of a contract or of a template: fields are `{{name}}`. */
const contractBody = z
  .string()
  .trim()
  .min(1, "Escribe el texto.")
  .max(MAX_CONTRACT_BODY, `Máximo ${MAX_CONTRACT_BODY.toLocaleString("es")} caracteres.`)
  .superRefine((body, ctx) => {
    const fields = fieldsOf(body);
    if (fields.length > MAX_CONTRACT_FIELDS) {
      ctx.addIssue({ code: "custom", message: `Máximo ${MAX_CONTRACT_FIELDS} campos distintos.` });
    }
    const long = fields.find((field) => field.label.length > MAX_FIELD_LABEL);
    if (long) ctx.addIssue({ code: "custom", message: `El nombre de un campo es demasiado largo: "${long.label.slice(0, 30)}…".` });
  });

const contractText = {
  heading: text(200).min(1, "Escribe el título del documento."),
  body: contractBody,
};

export const contractTemplateInput = z.object({
  name: text(120).min(1, "Ponle un nombre."),
  ...contractText,
});

export const newContractInput = z.object({
  templateId: z.string().min(1, "Elige una plantilla.").max(80),
  clientId: z.string().min(1, "Elige un cliente."),
  date: isoDate,
});

export const contractInput = z.object({
  clientId: z.string().min(1, "Elige un cliente."),
  date: isoDate,
  ...contractText,
  /** By field key. Values of fields that are not in the text are dropped. */
  values: z.record(z.string().max(MAX_FIELD_LABEL), z.string().trim().max(MAX_FIELD_VALUE, `Máximo ${MAX_FIELD_VALUE} caracteres.`)),
});

export type ContractTemplateInput = z.infer<typeof contractTemplateInput>;
export type NewContractInput = z.infer<typeof newContractInput>;
export type ContractInput = z.infer<typeof contractInput>;
