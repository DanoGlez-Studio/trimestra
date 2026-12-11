/**
 * What a workspace can change in the design of its invoices and quotes.
 *
 * Pure module shared by the editor (browser), the server actions and the PDF.
 * Each document kind has its own template; the logo is shared. Stored templates
 * go through `parseTemplate`, so options added later take their default value.
 */
import { z } from "zod";

export const DOCUMENT_KINDS = ["invoice", "quote"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

const label = (max = 40) => z.string().trim().min(1, "No puede quedar vacío.").max(max, `Máximo ${max} caracteres.`);
const freeText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`);

export const templateSchema = z.object({
  /** `modern`: open layout with an accent. `classic`: boxed, spreadsheet-like. */
  layout: z.enum(["modern", "classic"]),
  font: z.enum(["sans", "serif", "mono"]),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color no válido."),
  title: label(),
  labels: z.object({
    description: label(),
    quantity: label(20),
    price: label(20),
    total: label(20),
    grandTotal: label(),
  }),
  /** `hours` prints 3.5 as 3:30. It only changes how the quantity is written. */
  quantityFormat: z.enum(["number", "hours"]),
  show: z.object({
    logo: z.boolean(),
    /** Only quotes can hide it: an invoice must identify who issues it. */
    issuerFiscal: z.boolean(),
    contact: z.boolean(),
    /** Due date on invoices, "valid until" on quotes. */
    deadline: z.boolean(),
    payment: z.boolean(),
  }),
  /** Short text under the total. */
  totalNote: freeText(120),
  /** Text at the end of the document. */
  footer: freeText(500),
});

export type DocumentTemplate = z.infer<typeof templateSchema>;

const MODERN: DocumentTemplate = {
  layout: "modern",
  font: "sans",
  accent: "#0F63D6",
  title: "FACTURA",
  labels: { description: "Descripción", quantity: "Cant.", price: "Precio", total: "Total", grandTotal: "TOTAL" },
  quantityFormat: "number",
  show: { logo: true, issuerFiscal: true, contact: true, deadline: true, payment: true },
  totalNote: "",
  footer: "",
};

/** The design of every document that has not been customised. */
export const DEFAULT_TEMPLATES: Record<DocumentKind, DocumentTemplate> = {
  invoice: MODERN,
  quote: { ...MODERN, title: "PRESUPUESTO", labels: { ...MODERN.labels, description: "Concepto" } },
};

const CLASSIC: DocumentTemplate = {
  ...MODERN,
  layout: "classic",
  accent: "#CCCCCC",
  labels: { ...MODERN.labels, quantity: "Cantidad", grandTotal: "Total factura (€)" },
  show: { ...MODERN.show, deadline: false },
};

export interface TemplatePreset {
  id: "modern" | "classic" | "hours";
  name: string;
  description: string;
  templates: Record<DocumentKind, DocumentTemplate>;
}

/** Starting points offered by the editor. */
export const TEMPLATE_PRESETS: readonly TemplatePreset[] = [
  {
    id: "modern",
    name: "Moderna",
    description: "Limpia, con un color de acento.",
    templates: DEFAULT_TEMPLATES,
  },
  {
    id: "classic",
    name: "Clásica",
    description: "Con recuadros, como una hoja de cálculo.",
    templates: {
      invoice: CLASSIC,
      quote: {
        ...CLASSIC,
        title: "PRESUPUESTO",
        labels: { ...CLASSIC.labels, grandTotal: "Total presupuesto (€)" },
        footer: "Este documento no es una factura.",
      },
    },
  },
  {
    id: "hours",
    name: "Clásica por horas",
    description: "Como la clásica, con el tiempo de cada tarea.",
    templates: {
      invoice: { ...CLASSIC, labels: { ...CLASSIC.labels, quantity: "Tiempo" }, quantityFormat: "hours" },
      quote: {
        ...CLASSIC,
        title: "PRESUPUESTO",
        labels: { ...CLASSIC.labels, quantity: "Tiempo", grandTotal: "Total presupuesto (€)" },
        quantityFormat: "hours",
        show: { ...CLASSIC.show, issuerFiscal: false },
        footer: "Este documento no es una factura.",
      },
    },
  },
];

/** An invoice always identifies its issuer, whatever was sent or stored. */
export function enforceLegalFields(kind: DocumentKind, template: DocumentTemplate): DocumentTemplate {
  if (kind === "quote" || template.show.issuerFiscal) return template;
  return { ...template, show: { ...template.show, issuerFiscal: true } };
}

/** Reads a stored template; anything missing or no longer valid falls back to the default. */
export function parseTemplate(kind: DocumentKind, stored: unknown): DocumentTemplate {
  const base = DEFAULT_TEMPLATES[kind];
  if (!stored || typeof stored !== "object") return base;
  const value = stored as Partial<DocumentTemplate>;
  const parsed = templateSchema.safeParse({
    ...base,
    ...value,
    labels: { ...base.labels, ...value.labels },
    show: { ...base.show, ...value.show },
  });
  return parsed.success ? enforceLegalFields(kind, parsed.data) : base;
}

export function formatQuantity(quantity: number, format: DocumentTemplate["quantityFormat"]): string {
  if (format === "number") return String(quantity).replace(".", ",");
  const minutes = Math.round(quantity * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Black or white, whichever reads better on the colour. */
export function readableOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#111827" : "#FFFFFF";
}

/** Characters of the logo's data URL: about 375 KB of image. */
export const MAX_LOGO_LENGTH = 500_000;

/** PNG or JPEG only (what the PDF can draw), checked by its first bytes. */
export function isValidLogo(dataUrl: string): boolean {
  if (dataUrl.length > MAX_LOGO_LENGTH) return false;
  return (
    /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(dataUrl) ||
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(dataUrl)
  );
}

export const templatesInput = z.object({
  logo: z.string().refine(isValidLogo, "El logo debe ser una imagen PNG o JPG de menos de 375 KB.").nullable(),
  invoice: templateSchema,
  quote: templateSchema,
});

/** What the editor edits and the database stores. */
export type DocumentTemplates = z.infer<typeof templatesInput>;
