import { findDocumentRate, isRateOfRegion, percentOf, type Cents } from "@trimestra/core";
import { cellCents, cellDate, cellNumber, cellPercent, cellText, isBlank, normalize, type Cell, type Row, type Sheet } from "./cells";
import {
  expenseDraft,
  noDrafts,
  rateIdFor,
  type DraftDocument,
  type DraftExpense,
  type Drafts,
  type ImportContext,
  type ImportKind,
} from "./drafts";
import { buildLine } from "./lines";

/* A list with one record per row: the export of another program, or a hand-made table. */

export interface TableField {
  id: string;
  label: string;
  /** Without it there is nothing to import. */
  required?: boolean;
  /** Normalized header names that mean this field. */
  match: RegExp;
}

const DOCUMENT_FIELDS: TableField[] = [
  { id: "number", label: "Número", required: true, match: /^(n|nº|n°|no|num|numero)( de)?( factura| presupuesto| documento)?$|^(factura|presupuesto)( nº| n)?$|^serie y numero$/ },
  { id: "date", label: "Fecha", required: true, match: /^fecha( de)?( factura| emision| expedicion| presupuesto)?$/ },
  { id: "client", label: "Cliente", required: true, match: /^(nombre (del? )?)?(cliente|razon social|destinatario)$/ },
  { id: "nif", label: "NIF del cliente", match: /^(nif|cif|dni|cif ?\/ ?nif|nif ?\/ ?cif)( (del? )?cliente)?$/ },
  { id: "description", label: "Concepto", match: /^(concepto|descripcion|detalle|servicio)/ },
  { id: "quantity", label: "Cantidad", match: /^(cantidad|cant|uds?|unidades|horas)$/ },
  { id: "unitPrice", label: "Precio por unidad", match: /^(precio|tarifa)/ },
  { id: "base", label: "Base imponible", match: /^(base|base imponible|subtotal|neto|importe sin (iva|igic|impuestos))$/ },
  { id: "taxPercent", label: "Impuesto (%)", match: /^(% ?(de )?(iva|igic|impuesto)|(tipo )?(de )?(iva|igic) ?\(?%\)?|tipo (de )?(iva|igic|impositivo|impuesto))$/ },
  { id: "tax", label: "Impuesto (importe)", match: /^(cuota|importe|total)?( de)? ?(iva|igic|impuestos?)( \(?€\)?)?$/ },
  { id: "irpf", label: "IRPF", match: /irpf|retencion/ },
  { id: "total", label: "Total", match: /^(total|importe)( factura| presupuesto| total| con impuestos)?( \(?€\)?)?$/ },
  { id: "dueDate", label: "Vencimiento", match: /^(fecha (de )?)?(vencimiento|validez)$|^valido hasta$/ },
  { id: "paidDate", label: "Fecha de cobro", match: /^(fecha (de )?(cobro|pago)|cobrada el|pagada el)$/ },
  { id: "paymentMethod", label: "Forma de pago", match: /^(forma|metodo) de (pago|cobro)$/ },
  { id: "status", label: "Estado", match: /^(estado|situacion|cobrada|pagada|pagado|cobrado)$/ },
];

export const TABLE_FIELDS: Record<ImportKind, TableField[]> = {
  invoices: DOCUMENT_FIELDS,
  quotes: DOCUMENT_FIELDS.filter((field) => !["paidDate", "paymentMethod", "status"].includes(field.id)),
  expenses: [
    { id: "date", label: "Fecha", required: true, match: /^fecha/ },
    { id: "supplier", label: "Proveedor", required: true, match: /^(nombre (del? )?)?(proveedor|comercio|acreedor|emisor|razon social|concepto|descripcion)$/ },
    { id: "category", label: "Categoría", match: /^(categoria|tipo de gasto|cuenta)$/ },
    { id: "base", label: "Importe sin impuestos", match: /^(base|base imponible|subtotal|neto|importe sin (iva|igic|impuestos))$/ },
    DOCUMENT_FIELDS.find((field) => field.id === "taxPercent")!,
    DOCUMENT_FIELDS.find((field) => field.id === "tax")!,
    { id: "total", label: "Total", match: /^(total|importe|precio|cantidad|gasto)( total| con impuestos)?( \(?€\)?)?$/ },
    { id: "deductible", label: "Deducible", match: /^(deducible|desgravable|desgrabar|desgravar)$/ },
  ],
  clients: [
    { id: "client", label: "Nombre", required: true, match: /^(nombre|cliente|razon social|empresa|nombre (del? )?cliente|nombre fiscal)$/ },
    { id: "nif", label: "NIF", match: /^(nif|cif|dni|cif ?\/ ?nif|nif ?\/ ?cif)$/ },
    { id: "email", label: "Email", match: /^(e-?mail|correo|correo electronico)$/ },
    { id: "address", label: "Dirección", match: /^(direccion|domicilio|direccion fiscal)$/ },
  ],
};

/** Field id → column, for the fields that have one. */
export type Mapping = Readonly<Record<string, number>>;

export interface Table {
  sheet: Sheet;
  headerRow: number;
  headers: string[];
  kind: ImportKind;
  mapping: Mapping;
}

const KINDS = Object.keys(TABLE_FIELDS) as ImportKind[];

export function guessMapping(headers: readonly string[], kind: ImportKind): Mapping {
  const names = headers.map(normalize);
  const taken = new Set<number>();
  const mapping: Record<string, number> = {};
  for (const field of TABLE_FIELDS[kind]) {
    const col = names.findIndex((name, i) => !taken.has(i) && field.match.test(name));
    if (col < 0) continue;
    taken.add(col);
    mapping[field.id] = col;
  }
  return mapping;
}

/** Finds the header row and what the table contains. The person can correct both. */
export function detectTable(sheet: Sheet): Table | null {
  const inName = normalize(sheet.name);
  const hint: ImportKind | null = /factura|ingreso|venta/.test(inName)
    ? "invoices"
    : /presupuesto/.test(inName)
      ? "quotes"
      : /gasto|compra/.test(inName)
        ? "expenses"
        : /cliente|contacto/.test(inName)
          ? "clients"
          : null;

  let best: { table: Table; score: number } | null = null;
  sheet.rows.slice(0, 20).forEach((row, headerRow) => {
    const headers = row.map(cellText);
    if (headers.filter(Boolean).length < 2) return;
    for (const kind of KINDS) {
      const mapping = guessMapping(headers, kind);
      const required = TABLE_FIELDS[kind].filter((field) => field.required);
      const found = required.filter((field) => field.id in mapping).length;
      const mentions = kind === "quotes" && headers.some((h) => normalize(h).includes("presupuesto"));
      const score =
        Object.keys(mapping).length + (found / required.length) * 4 + (kind === hint ? 2 : 0) + (mentions ? 1 : 0) - (kind === "quotes" ? 0.5 : 0);
      if (Object.keys(mapping).length >= 2 && (!best || score > best.score)) best = { table: { sheet, headerRow, headers, kind, mapping }, score };
    }
  });
  if (best) return (best as { table: Table }).table;

  // Unknown headers: the person says what each column is.
  const headerRow = sheet.rows.findIndex((row) => row.filter((cell) => typeof cell === "string" && cell.trim()).length >= 2);
  if (headerRow < 0 || headerRow === sheet.rows.length - 1) return null;
  return { sheet, headerRow, headers: sheet.rows[headerRow].map(cellText), kind: hint ?? "expenses", mapping: {} };
}

/** Required fields that still need a column. */
export function missingFields({ kind, mapping }: Pick<Table, "kind" | "mapping">): string[] {
  const missing = TABLE_FIELDS[kind].filter((field) => field.required && !(field.id in mapping)).map((field) => field.label);
  const amounts = kind === "expenses" ? ["base", "total"] : kind === "clients" ? [] : ["base", "total", "unitPrice"];
  if (amounts.length > 0 && !amounts.some((id) => id in mapping)) missing.push("Total");
  return missing;
}

export function readTable(table: Table, context: ImportContext): Drafts {
  const drafts = noDrafts();
  const { sheet, headerRow, kind, mapping } = table;
  if (missingFields(table).length > 0) return drafts;

  const rows = sheet.rows
    .map((row, index) => ({ row, index, get: (id: string): Cell => (id in mapping ? (row[mapping[id]] ?? null) : null) }))
    .slice(headerRow + 1)
    .filter(({ row }) => !row.every(isBlank))
    .filter(({ row }) => !isTotalRow(row));
  const common = (index: number) => ({ key: `${sheet.name}:${index}`, source: `${sheet.name}, fila ${index + 1}` });

  if (kind === "clients") {
    drafts.clients = rows.map(({ get, index }) => ({
      ...common(index),
      name: cellText(get("client")),
      nif: cellText(get("nif")),
      email: cellText(get("email")),
      address: cellText(get("address")),
    }));
  } else if (kind === "expenses") {
    drafts.expenses = rows.map(({ get, index }) => readExpense(get, common(index)));
  } else {
    drafts[kind] = groupByNumber(rows.map(({ get, index }) => readDocument(get, common(index), context)));
  }
  return drafts;
}

/** "Total" at the start of a row: the sum under a table. */
function isTotalRow(row: Row): boolean {
  return /^(sub)?total(es)?\b/.test(normalize(cellText(row.find((cell) => !isBlank(cell)))));
}

type Get = (id: string) => Cell;

function readExpense(get: Get, common: { key: string; source: string }): DraftExpense {
  const notices: string[] = [];
  const total = cellCents(get("total"));
  const percent = cellPercent(get("taxPercent"));
  let base = cellCents(get("base"));
  let tax = cellCents(get("tax"));
  if (base === null && total !== null) {
    if (tax === null && percent !== null) base = Math.round(total / (1 + percent / 100));
    else base = total - (tax ?? 0);
    tax ??= total - base;
    if (percent === null && isBlank(get("tax"))) notices.push("El archivo no separa el impuesto: va incluido en el importe.");
  } else if (base !== null && tax === null) {
    tax = total !== null ? total - base : percent !== null ? percentOf(base, percent) : 0;
  }
  if (base !== null && total !== null && base + (tax ?? 0) !== total) notices.push("El importe más el impuesto no da el total.");
  if (base === null) notices.push("No encontramos el importe.");
  const answer = normalize(cellText(get("deductible")));
  return expenseDraft({
    ...common,
    date: cellDate(get("date")) ?? "",
    supplier: cellText(get("supplier")),
    category: cellText(get("category")),
    base: base ?? 0,
    tax: tax ?? 0,
    notices,
    ...(answer ? { deductible: /^(si|s|x|true|1|yes)$/.test(answer) } : {}),
  });
}

function readDocument(get: Get, common: { key: string; source: string }, context: ImportContext): DraftDocument {
  const notices: string[] = [];
  const total = cellCents(get("total"));
  const statedBase = cellCents(get("base"));
  const taxAmount = cellCents(get("tax"));

  /* Tax: the percentage, or the one that gives the amounts */
  const reference = statedBase ?? (total !== null && taxAmount !== null ? total - taxAmount : null);
  const percent = cellPercent(get("taxPercent")) ?? (reference && taxAmount !== null ? Math.round((taxAmount / reference) * 1000) / 10 : null);
  let taxRateId: string | null = null;
  if (percent !== null) {
    const other = context.region === "canarias" ? "peninsula" : "canarias";
    taxRateId = rateIdFor(context.region, percent) ?? rateIdFor(other, percent) ?? null;
    if (!taxRateId) notices.push(`No reconocemos un impuesto del ${String(percent).replace(".", ",")} %.`);
    else if (!isRateOfRegion(context.region, taxRateId)) notices.push("Lleva un impuesto distinto al de tu región fiscal actual.");
  }

  /* IRPF: a percentage, or an amount of the base */
  const irpfCell = get("irpf");
  const irpfNumber = Math.abs(cellNumber(irpfCell) ?? cellPercent(irpfCell) ?? 0);
  const asPercent = cellText(irpfCell).includes("%") || [0, 0.07, 0.15, 7, 15].includes(irpfNumber);
  const irpfPercent = asPercent
    ? Math.abs(cellPercent(irpfCell) ?? 0)
    : statedBase
      ? Math.round((irpfNumber * 100_000) / statedBase) / 10
      : 0;

  /* Amount: unit price, base, or total without taxes */
  const description = cellText(get("description")) || "Servicios";
  let base = statedBase;
  if (base === null && isBlank(get("unitPrice")) && total !== null) {
    const rate = taxRateId ? findDocumentRate(taxRateId).percent : 0;
    base = Math.round(total / (1 + (rate - irpfPercent) / 100));
    if (!taxRateId) notices.push("El archivo no dice qué impuesto lleva: hemos tomado el total como base.");
  }
  const built = buildLine(description, { quantity: get("quantity"), unitPrice: get("unitPrice"), total: base === null ? null : base / 100 });
  if (built?.notice) notices.push(built.notice);

  const date = cellDate(get("date")) ?? "";
  const status = normalize(cellText(get("status")));
  const paidOn = cellDate(get("paidDate"));
  const paid = paidOn !== null || /^(cobrad|pagad|si$|x$|true$)/.test(status);
  return {
    ...common,
    number: cellText(get("number")),
    date,
    dueDate: cellDate(get("dueDate")),
    client: { name: cellText(get("client")), nif: cellText(get("nif")), address: "" },
    lines: built ? [built.line] : [],
    taxRateId,
    irpfPercent,
    payment: paid ? { date: paidOn ?? date, method: cellText(get("paymentMethod")) } : null,
    voided: /^anulad/.test(status),
    statedTotal: total,
    notices,
  };
}

/**
 * Programs export an invoice with several lines as several rows with the same
 * number, client and date. Their total is either repeated or split by line.
 */
function groupByNumber(drafts: DraftDocument[]): DraftDocument[] {
  const groups = new Map<string, DraftDocument[]>();
  for (const draft of drafts) {
    // Without a number, or identical to a previous row, it stays on its own to be reviewed.
    const id = [draft.number, normalize(draft.client.name), draft.date].join("|");
    const group = groups.get(id);
    const repeated = group?.some((other) => JSON.stringify(other.lines) === JSON.stringify(draft.lines));
    if (draft.number && group && !repeated) group.push(draft);
    else groups.set(group ? draft.key : id, [draft]);
  }
  return [...groups.values()].map((group) => {
    if (group.length === 1) return group[0];
    const totals = group.map((draft) => draft.statedTotal).filter((total): total is Cents => total !== null);
    const same = totals.length === group.length && new Set(totals).size === 1;
    const mixed = new Set(group.map((draft) => draft.taxRateId)).size > 1;
    return {
      ...group[0],
      lines: group.flatMap((draft) => draft.lines),
      statedTotal: totals.length === 0 ? null : same ? totals[0] : totals.reduce((sum, total) => sum + total, 0),
      notices: [
        ...new Set([...group.flatMap((draft) => draft.notices), ...(mixed ? ["Tiene líneas con impuestos distintos, y cada factura solo puede llevar uno."] : [])]),
      ],
    };
  });
}
