import { isRateOfRegion, type Cents, type TaxRegion } from "@trimestra/core";
import { cellCents, cellDate, cellPercent, cellText, isBlank, normalize, type Cell, type Row, type Sheet } from "./cells";
import { rateIdFor, type DraftDocument, type ImportContext } from "./drafts";
import { buildLine } from "./lines";

/*
 * A sheet laid out like a printed invoice or quote: title, number, client,
 * lines and totals. Positions change from one template to another, so
 * everything is found by its label.
 */

interface Found {
  row: number;
  col: number;
}

const LABEL =
  /^(factura|presupuesto|cliente|facturar a|datos del cliente|destinatario|cif|nif|dni|nie|c ?i ?f|fecha|vencimiento|tel|telefono|movil|e-?mail|correo|leyenda|realizado|estimado|iban|forma de pago|metodo de pago|base|total|descripcion|concepto)(\s*[:/(].*)?$/;
const FISCAL_ID = /^(cif|nif|dni|nie)(\s*\/\s*(cif|nif|dni|nie))*\s*:?$/;
const CLIENT = /^(cliente|facturar a|datos del cliente|destinatario)\s*:?$/;
const NUMBER = /\d+\s*[-/]\s*\d+/;

const HEADER = {
  description: /^(descripcion|concepto|detalle|servicio)/,
  quantity: /^(cantidad|cant|tiempo|horas|uds?|unidades)\b/,
  unitPrice: /^(precio|tarifa|importe unitario|p ?unit)/,
  total: /^(total|importe|subtotal)\b/,
};

export function parseDocumentSheet(
  sheet: Sheet,
  context: ImportContext,
): { kind: "invoices" | "quotes"; draft: DraftDocument } | null {
  const { rows } = sheet;
  const at = ({ row, col }: Found): Cell => rows[row]?.[col] ?? null;
  const labelAt = (found: Found) => normalize(cellText(at(found)));

  function find(pattern: RegExp, from = 0, to = rows.length): Found[] {
    const found: Found[] = [];
    for (let row = from; row < Math.min(to, rows.length); row++) {
      rows[row].forEach((_, col) => {
        if (pattern.test(labelAt({ row, col }))) found.push({ row, col });
      });
    }
    return found;
  }

  /** First cell to the right with something in it. */
  function rightOf({ row, col }: Found): Cell {
    return rows[row].slice(col + 1).find((cell) => !isBlank(cell)) ?? null;
  }
  const below = ({ row, col }: Found): Cell => at({ row: row + 1, col });

  const [title] = find(/^(factura|presupuesto)\b/, 0, 15);
  if (!title) return null;
  const headerRow = rows.findIndex(
    (row, i) => i > title.row && hasCell(row, HEADER.description) && (hasCell(row, HEADER.total) || hasCell(row, HEADER.unitPrice)),
  );
  if (headerRow < 0) return null;
  const kind = labelAt(title).startsWith("factura") ? "invoices" : "quotes";
  const notices: string[] = [];

  /* Number */
  const inTitle = /(?:n[ºo°]?|num(?:ero)?)?\s*:?\s*([a-z]*[-/ ]?\d[\w/-]*)$/i.exec(cellText(at(title)).replace(/^\S+\s*/, ""));
  const beside = cellText(rightOf(title));
  const inName = NUMBER.exec(sheet.name)?.[0].replace(/\s/g, "") ?? "";
  const number = (/\d/.test(beside) && beside) || inTitle?.[1] || (/\d/.test(cellText(below(title))) && cellText(below(title))) || inName;
  if (inName && number && !number.includes(inName)) {
    notices.push(`La hoja se llama «${sheet.name}», pero dentro pone ${number}. Comprueba cuál es el número bueno.`);
  }

  /* Lines: from the header of the table to the first total */
  const col = (pattern: RegExp) => rows[headerRow].findIndex((cell) => pattern.test(normalize(cellText(cell))));
  const cols = {
    description: col(HEADER.description),
    quantity: col(HEADER.quantity),
    unitPrice: col(HEADER.unitPrice),
    total: col(HEADER.total),
  };
  const [end] = find(/^(base imponible|base|subtotal|forma de pago|metodo de pago|total)\b/, headerRow + 1);
  const endRow = end?.row ?? rows.length;
  const lines: DraftDocument["lines"] = [];
  for (const row of rows.slice(headerRow + 1, endRow)) {
    const description = cellText(row[cols.description]);
    const built = buildLine(description || "Concepto", {
      quantity: row[cols.quantity],
      unitPrice: row[cols.unitPrice],
      total: row[cols.total],
    });
    const previous = lines.at(-1);
    if (built && (description || built.line.unitPrice !== 0)) {
      lines.push(built.line);
      if (built.notice) notices.push(built.notice);
    } else if (description && previous) previous.description += ` ${description}`;
  }

  /* Dates */
  const dateOf = (pattern: RegExp): string | null => {
    for (const label of find(pattern, 0, headerRow)) {
      const inside = /\d.*$/.exec(cellText(at(label)))?.[0];
      const date = cellDate(below(label)) ?? cellDate(rightOf(label)) ?? cellDate(inside);
      if (date) return date;
    }
    return null;
  };
  const date = dateOf(/^fecha(?! de venc)/) ?? "";
  const dueDate = dateOf(/^(fecha de vencimiento|vencimiento|vence|valido hasta|validez)/);

  /* Totals */
  const amounts = ({ row, col }: Found): Cell[] => rows[row].slice(col + 1).filter((cell) => !isBlank(cell));
  const amountOf = (found: Found | undefined): Cents | null => (found ? cellCents(amounts(found).at(-1)) : null);
  const percentOf = (found: Found): number | null => {
    const inLabel = /([\d.,]+\s*%)/.exec(cellText(at(found)))?.[1];
    const cells = amounts(found);
    const alone = cells.length === 1 && !cellText(cells[0]).includes("%");
    return cellPercent(inLabel) ?? (alone ? null : cellPercent(cells[0]));
  };
  const statedTotal = amountOf(find(/^total(?! (igic|iva|irpf))\b/, endRow).at(-1));
  const base = lines.reduce((sum, line) => sum + Math.round(line.quantity * line.unitPrice), 0);

  const [taxLabel] = find(/^((total|cuota|importe) )?(igic|iva)\b/, endRow);
  const fromAmount = (found: Found) => (base > 0 ? Math.round(((amountOf(found) ?? 0) / base) * 1000) / 10 : 0);
  let taxRateId: string | null = null;
  if (taxLabel) {
    const region: TaxRegion = /igic/.test(labelAt(taxLabel)) ? "canarias" : "peninsula";
    const percent = percentOf(taxLabel) ?? fromAmount(taxLabel);
    const exempt = find(region === "canarias" ? /franquicia/ : /exen(ta|to|cion)/).length > 0;
    taxRateId = rateIdFor(region, percent, exempt) ?? null;
    if (!taxRateId) notices.push(`No reconocemos un impuesto del ${String(percent).replace(".", ",")} %.`);
    else if (!isRateOfRegion(context.region, taxRateId)) notices.push("Lleva un impuesto distinto al de tu región fiscal actual.");
  }
  const [irpfLabel] = find(/^((total|cuota) )?(retencion|irpf)/, endRow);
  const irpfPercent = irpfLabel ? Math.abs(percentOf(irpfLabel) ?? fromAmount(irpfLabel)) : 0;

  /* Payment: method and date under "Forma de pago" */
  const [method] = find(/^(forma|metodo) de pago/);
  let payment: DraftDocument["payment"] = null;
  if (method && kind === "invoices") {
    const totalsCol = find(/^base/, endRow)[0]?.col ?? Infinity;
    const near = [...rows[method.row].slice(method.col + 1, totalsCol), ...(rows[method.row + 1] ?? []).slice(method.col, totalsCol)];
    const paidOn = near.map(cellDate).find(Boolean);
    const name = near.map(cellText).find((text) => text && !cellDate(text)) ?? "";
    if (paidOn) payment = { date: paidOn, method: name };
  }

  return {
    kind,
    draft: {
      key: sheet.name,
      source: sheet.name,
      number,
      date,
      dueDate,
      client: findClient(),
      lines,
      taxRateId,
      irpfPercent,
      payment,
      voided: false,
      statedTotal,
      notices,
    },
  };

  /**
   * The client is under a label ("Cliente"), or next to a tax id that is not
   * the one of the workspace. Their address is in the cells below the name.
   */
  function findClient(): DraftDocument["client"] {
    const own = (value: string) => [normalize(context.name), normalize(context.nif)].includes(normalize(value));
    const usable = (cell: Cell) => {
      const value = cellText(cell);
      return /[a-z]/i.test(value) && !LABEL.test(normalize(value)) && !own(value);
    };
    const ids = find(FISCAL_ID, 0, headerRow)
      .map((label) => {
        const value = [below(label), rightOf(label)].map(cellText).find((text) => /\d{5}/.test(text) && !cellDate(text)) ?? "";
        return { ...label, value };
      })
      .filter(({ value }) => !value || !own(value));

    const [label] = find(CLIENT, 0, headerRow);
    let name: Found | null = null;
    if (label) {
      const beside = rows[label.row].findIndex((cell, i) => i > label.col && usable(cell));
      name = beside >= 0 ? { row: label.row, col: beside } : usable(below(label)) ? { row: label.row + 1, col: label.col } : null;
    } else {
      for (const id of ids) {
        const beside = rows[id.row].findIndex((cell, i) => i !== id.col && usable(cell) && cellText(cell) !== id.value);
        if (beside >= 0) {
          name = { row: id.row, col: beside };
          break;
        }
      }
    }
    if (!name) return { name: "", nif: "", address: "" };

    const address: string[] = [];
    for (let row = name.row + 1; row < Math.min(name.row + 5, headerRow); row++) {
      const cell = at({ row, col: name.col });
      if (usable(cell)) address.push(cellText(cell));
      else if (address.length > 0) break;
    }
    const { row } = name;
    const nif = ids.filter((id) => id.value && Math.abs(id.row - row) <= 5).sort((a, b) => Math.abs(a.row - row) - Math.abs(b.row - row))[0];
    return { name: cellText(at(name)), nif: nif?.value ?? "", address: address.join(", ") };
  }
}

function hasCell(row: Row, pattern: RegExp): boolean {
  return row.some((cell) => pattern.test(normalize(cellText(cell))));
}
