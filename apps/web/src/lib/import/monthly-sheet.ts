import { cellCents, cellNumber, cellText, lastDayOfMonth, monthIndex, normalize, type Row, type Sheet } from "./cells";
import { expenseDraft, type DraftExpense, type ImportContext } from "./drafts";

/*
 * A yearly summary: one column per month and one row per supplier, with
 * sections such as "Ingresos" or "Gastos deducibles". Only the expenses are
 * imported: the income of a summary has no invoice number or client data.
 */

type Section = "income" | "expenses" | "fiscal" | "other";

function sectionOf(title: string): Section {
  const value = normalize(title);
  if (/fiscal|impuesto|hacienda|prestamo/.test(value)) return "fiscal";
  if (/gasto|compra|pago/.test(value)) return "expenses";
  if (/ingreso|venta|factura|cobro/.test(value)) return "income";
  return "other";
}

const SUMMARY = /\b(sub)?total(es)?\b|^(ganancia|beneficio|resultado|saldo|balance)/;

/** Columns of the header row, from the first month on; January again after December is next year's. */
function monthColumns(row: Row): { col: number; month: number; nextYear: boolean }[] {
  const first = row.findIndex((cell) => monthIndex(cell) !== null);
  const columns: { col: number; month: number; nextYear: boolean }[] = [];
  for (let col = first; first >= 0 && col < row.length; col++) {
    const month = monthIndex(row[col]);
    if (month === null) break;
    const previous = columns.at(-1);
    columns.push({ col, month, nextYear: Boolean(previous && (previous.nextYear || month < previous.month)) });
  }
  return columns;
}

export function parseMonthlySheet(
  sheet: Sheet,
  context: ImportContext,
): { expenses: DraftExpense[]; notices: string[] } | null {
  const header = sheet.rows.findIndex((row) => monthColumns(row).length >= 3);
  if (header < 0) return null;
  const months = monthColumns(sheet.rows[header]);
  const firstCol = months[0].col;

  const above = [...sheet.rows.slice(0, header).flat(), ...sheet.rows[header].slice(0, firstCol)];
  const isYear = (value: number | null) => value !== null && Number.isInteger(value) && value >= 2000 && value <= 2100;
  const yearCell = above.find((cell) => isYear(cellNumber(cell)));
  const inName = /\b(20\d{2})\b/.exec(sheet.name)?.[1];
  const year = Number(yearCell ?? inName ?? context.today.slice(0, 4));
  const notices: string[] = [];
  if (yearCell === undefined && !inName) notices.push(`«${sheet.name}» no dice de qué año es: hemos supuesto ${year}.`);

  const titles = above.map(cellText).filter((text) => text && sectionOf(text) !== "other");
  let section: Section = titles.length > 0 ? sectionOf(titles.at(-1)!) : "expenses";
  let skippedIncome = false;
  const expenses: DraftExpense[] = [];

  sheet.rows.forEach((row, index) => {
    if (index <= header) return;
    const label = row.slice(0, firstCol).map(cellText).find(Boolean) ?? "";
    const amounts = months.map(({ col }) => cellCents(row[col]));
    if (amounts.every((amount) => amount === null)) {
      const title = label || months.map(({ col }) => cellText(row[col])).find(Boolean);
      if (title) section = sectionOf(title);
      return;
    }
    if (!label || SUMMARY.test(normalize(label))) {
      // "Trimestre 1:" and similar tables under the summary.
      if (!label && months.some(({ col }) => /[a-z]/i.test(cellText(row[col]).replace(/€|eur/gi, "")))) section = "other";
      return;
    }
    if (section === "income") skippedIncome ||= amounts.some(Boolean);
    if (section !== "expenses" && section !== "fiscal") return;

    const fiscal = section === "fiscal";
    const supplier = normalize(label) === "ss" ? "Seguridad Social" : label;
    months.forEach(({ col, month, nextYear }, i) => {
      const amount = amounts[i];
      if (!amount) return;
      const lastDay = lastDayOfMonth(nextYear ? year + 1 : year, month);
      const thisMonth = lastDay.slice(0, 7) === context.today.slice(0, 7);
      expenses.push(
        expenseDraft({
          key: `${sheet.name}:${index}:${col}`,
          source: `${sheet.name}, fila ${index + 1}`,
          date: thisMonth ? context.today : lastDay,
          supplier,
          base: amount,
          ...(fiscal ? { deductible: false, unlikely: true, notices: ["Los impuestos y los préstamos no suelen ser un gasto deducible."] } : {}),
        }),
      );
    });
  });

  if (skippedIncome) notices.push(`Los ingresos de «${sheet.name}» no se importan desde un resumen. Importa las facturas.`);
  if (expenses.length > 0) {
    notices.push(`«${sheet.name}» solo tiene totales por mes: cada gasto lleva el último día de su mes y el impuesto va incluido en el importe.`);
  }
  return { expenses, notices };
}
