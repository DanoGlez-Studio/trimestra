import { deductibleByDefaultFor, REGIONS, type Cents, type InvoiceLine, type TaxRegion } from "@trimestra/core";
import { normalize } from "./cells";

/*
 * What was found in the file, before the person reviews it. Nothing here is
 * trusted: `review.ts` checks it and the server checks it again.
 */

export interface DraftClient {
  key: string;
  /** Where it comes from: the sheet, or the row of a table. */
  source: string;
  name: string;
  nif: string;
  email: string;
  address: string;
}

export interface DraftDocument {
  key: string;
  source: string;
  number: string;
  /** ISO, or empty when the file does not have it. */
  date: string;
  /** Due date of an invoice, or last day a quote is valid. */
  dueDate: string | null;
  client: { name: string; nif: string; address: string };
  lines: InvoiceLine[];
  /** NULL when the file does not say it: the person chooses one for all. */
  taxRateId: string | null;
  irpfPercent: number;
  /** Set when the invoice is already collected, always in full. */
  payment: { date: string; method: string } | null;
  voided: boolean;
  /** Total written in the file, to check ours against it. */
  statedTotal: Cents | null;
  /** Things to look at, found while reading. */
  notices: string[];
}

export interface DraftExpense {
  key: string;
  source: string;
  date: string;
  supplier: string;
  category: string;
  base: Cents;
  tax: Cents;
  deductible: boolean;
  /** Tax payments and loans: they start unselected. */
  unlikely: boolean;
  notices: string[];
}

export type ImportKind = "invoices" | "quotes" | "expenses" | "clients";

export interface Drafts {
  invoices: DraftDocument[];
  quotes: DraftDocument[];
  expenses: DraftExpense[];
  clients: DraftClient[];
  /** About the whole file: what was left out and why. */
  notices: string[];
}

export const noDrafts = (): Drafts => ({ invoices: [], quotes: [], expenses: [], clients: [], notices: [] });

/** The workspace's own data, to tell the issuer from the client and choose the taxes. */
export interface ImportContext {
  name: string;
  nif: string;
  region: TaxRegion;
  today: string;
}

/** Rate of the region with that percentage. `undefined`: there is none. */
export function rateIdFor(region: TaxRegion, percent: number, exempt = false): string | undefined {
  const rates = REGIONS[region].rates.filter((rate) => rate.percent === percent);
  return (rates.find((rate) => Boolean(rate.exemptionNote) === exempt) ?? rates[0])?.id;
}

const CATEGORY_WORDS: [category: string, words: string][] = [
  ["Seguridad Social", "ss|seguridad social|tgss|cuota de autonomos|cuota autonomos"],
  ["Servidores y dominios", "ovh|ovh cloud|hetzner|cloudflare|aws|digitalocean|vercel|namecheap|godaddy|ionos|hosting|dominio|dominios|servidor"],
  ["Software y suscripciones", "icloud|google|google play|discord|cursor|github|openai|chatgpt|claude|anthropic|adobe|microsoft|notion|figma|canva|spotify|twitter|software"],
  ["Viajes", "ryanair|iberia|binter|vueling|balearia|fred olsen|air europa|renfe|uber|cabify|taxi|booking|airbnb|hotel|vuelo|vuelos|viajes"],
  ["Comidas", "comida|comidas|restaurante|cafeteria|glovo|just eat"],
  ["Asesoría", "gestion|gestoria|asesoria|asesor|notaria"],
  ["Equipos informáticos", "pc componentes|pccomponentes|apple|ordenador|monitor"],
  ["Material de oficina", "amazon|aliexpress|ikea|leroy merlin|papeleria|muebles"],
  ["Telefonía e internet", "movistar|vodafone|orange|yoigo|digi|lowi|internet|telefono"],
  ["Publicidad y marketing", "publicidad|meta ads|google ads|facebook ads"],
  ["Seguros", "seguro|seguros|mapfre|axa|allianz"],
  ["Alquiler", "alquiler|coworking"],
];

/** Suggested category for a supplier; the person can change it later. */
export function guessCategory(supplier: string): string {
  const name = normalize(supplier);
  const match = CATEGORY_WORDS.find(([, words]) => new RegExp(`(^|\\W)(${words})($|\\W)`).test(name));
  return match?.[0] ?? "Otros";
}

export function expenseDraft(
  fields: Pick<DraftExpense, "key" | "source" | "date" | "supplier" | "base"> & Partial<DraftExpense>,
): DraftExpense {
  const category = fields.category || guessCategory(fields.supplier);
  return { tax: 0, deductible: deductibleByDefaultFor(category), unlikely: false, notices: [], ...fields, category };
}
