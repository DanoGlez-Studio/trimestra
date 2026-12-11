import type { Sheet } from "./cells";
import { parseDocumentSheet } from "./document-sheet";
import { noDrafts, type Drafts, type ImportContext } from "./drafts";
import { parseMonthlySheet } from "./monthly-sheet";
import { detectTable, type Table } from "./table-sheet";

export interface Recognized {
  /** Read without asking anything. */
  drafts: Drafts;
  /** Lists whose columns the person can correct before reading them. */
  tables: Table[];
}

export function recognize(sheets: readonly Sheet[], context: ImportContext): Recognized {
  const drafts = noDrafts();
  const tables: Table[] = [];
  for (const sheet of sheets) {
    if (sheet.rows.length === 0) continue;
    const document = parseDocumentSheet(sheet, context);
    if (document) {
      drafts[document.kind].push(document.draft);
      continue;
    }
    const monthly = parseMonthlySheet(sheet, context);
    if (monthly) {
      drafts.expenses.push(...monthly.expenses);
      drafts.notices.push(...monthly.notices);
      continue;
    }
    const table = detectTable(sheet);
    if (table) tables.push(table);
    else drafts.notices.push(`No hemos encontrado datos en «${sheet.name}».`);
  }
  return { drafts, tables };
}
