import { addDays, monthLong, monthShort, parseEUR, toCents, toISODate, type Cents } from "@trimestra/core";

/** A cell as read from the file: CSV gives only text; XLSX, also numbers and dates. */
export type Cell = string | number | boolean | Date | null;
export type Row = readonly Cell[];

export interface Sheet {
  name: string;
  rows: readonly Row[];
}

/** Lower case, without accents, dots or repeated spaces: for comparing labels and names. */
export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ.]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function cellText(cell: Cell | undefined): string {
  if (cell === null || cell === undefined || cell instanceof Date) return "";
  return String(cell).replace(/\s+/g, " ").trim();
}

export const isBlank = (cell: Cell | undefined) => cell === null || cell === undefined || cell === "" || (typeof cell === "string" && !cell.trim());

/** Amount in cents. Text accepts `1.250,75 €`, `1250.75`, `1,250.75` and `-5`. */
export function cellCents(cell: Cell | undefined): Cents | null {
  if (typeof cell === "number") return toCents(cell);
  if (typeof cell !== "string") return null;
  const value = cellNumber(cell);
  return value === null ? null : toCents(value);
}

/** A number typed in Spanish or English style. A percentage or a time is not one. */
export function cellNumber(cell: Cell | undefined): number | null {
  if (typeof cell === "number") return cell;
  if (typeof cell !== "string") return null;
  let value = cell.replace(/€|eur(os?)?\b/gi, "").replace(/\s/g, "").replace("−", "-");
  if (!/^-?[\d.,]+$/.test(value) || !/\d/.test(value)) return null;
  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  if (comma > dot) value = value.replace(/\./g, "").replace(",", ".");
  else if (comma >= 0) value = value.replace(/,/g, "");
  // Only dots, in groups of three: thousands (`1.250`), as Spanish sheets write them.
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(value)) value = value.replace(/\./g, "");
  const number = Number(value);
  return Number.isFinite(number) ? number : parseEUR(cell);
}

/** `7,00%`, `0.07` (how XLSX stores it) and `7` are all 7. */
export function cellPercent(cell: Cell | undefined): number | null {
  if (typeof cell === "string" && cell.includes("%")) return cellNumber(cell.replace("%", ""));
  const value = cellNumber(cell);
  if (value === null) return null;
  return Math.abs(value) < 1 ? Math.round(value * 10_000) / 100 : value;
}

function isoOf(year: number, month: number, day: number): string | null {
  const full = year < 100 ? 2000 + year : year;
  const date = new Date(Date.UTC(full, month - 1, day));
  // Rejects 31/02 and the like, which `Date` would move to March.
  if (full < 1990 || full > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return toISODate(date);
}

/** ISO date. Text is read day first, as in Spain. */
export function cellDate(cell: Cell | undefined): string | null {
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? null : isoOf(cell.getUTCFullYear(), cell.getUTCMonth() + 1, cell.getUTCDate());
  if (typeof cell !== "string") return null;
  const value = cell.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(value);
  if (iso) return isoOf(+iso[1], +iso[2], +iso[3]);
  const spanish = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?: .*)?$/.exec(value);
  if (spanish) return isoOf(+spanish[3], +spanish[2], +spanish[1]);
  const long = /^(\d{1,2})(?: de)? ([a-z]+)(?: de)? (\d{4})$/.exec(normalize(value));
  const month = long ? monthIndex(long[2]) : null;
  return long && month !== null ? isoOf(+long[3], month + 1, +long[1]) : null;
}

/**
 * Hours of a time cell: `3:30:00` is 3.5. The XLSX reader gives them as dates
 * counted from the first day of the file's calendar, 1900 or 1904 (1 January is
 * day 1 in the first and day 0 in the second).
 */
export function cellHours(cell: Cell | undefined): number | null {
  if (cell instanceof Date && cell.getUTCFullYear() < 1905) {
    const start = cell.getUTCFullYear() === 1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 31);
    return (cell.getTime() - start) / 3_600_000;
  }
  if (typeof cell !== "string") return null;
  const time = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(cell.trim());
  return time ? +time[1] + +time[2] / 60 + +(time[3] ?? 0) / 3600 : null;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => [monthLong(i), monthShort(i)]);

/** 0 for `Enero` or `ene`. */
export function monthIndex(cell: Cell | undefined): number | null {
  const value = normalize(cellText(cell));
  const index = MONTHS.findIndex((names) => names.includes(value) || (value === "sept" && names[1] === "sep"));
  return index < 0 ? null : index;
}

export function lastDayOfMonth(year: number, month: number): string {
  return addDays(toISODate(new Date(Date.UTC(year, month + 1, 1))), -1);
}
