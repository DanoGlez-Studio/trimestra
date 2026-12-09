export type Quarter = 1 | 2 | 3 | 4;

export interface QuarterRef {
  year: number;
  quarter: Quarter;
}

const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTHS_LONG = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** Parses an ISO date (`2026-12-29`) as a calendar date, without time zone shifts. */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** `29/12/2026` */
export function formatDate(iso: string): string {
  const d = parseISODate(iso);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

/** `Martes 22/12/2026` */
export function formatLongDate(iso: string): string {
  const d = parseISODate(iso);
  const weekday = WEEKDAYS[d.getUTCDay()];
  return `${weekday[0].toUpperCase()}${weekday.slice(1)} ${formatDate(iso)}`;
}

export function monthShort(monthIndex: number): string {
  return MONTHS_SHORT[monthIndex];
}

export function monthLong(monthIndex: number): string {
  return MONTHS_LONG[monthIndex];
}

export function quarterOf(iso: string): QuarterRef {
  const d = parseISODate(iso);
  return { year: d.getUTCFullYear(), quarter: (Math.floor(d.getUTCMonth() / 3) + 1) as Quarter };
}

/** First and last day (inclusive, ISO) of a quarter. */
export function quarterRange({ year, quarter }: QuarterRef): { start: string; end: string } {
  const startMonth = (quarter - 1) * 3;
  const start = new Date(Date.UTC(year, startMonth, 1));
  const end = new Date(Date.UTC(year, startMonth + 3, 0));
  return { start: toISODate(start), end: toISODate(end) };
}

export function isInQuarter(iso: string, ref: QuarterRef): boolean {
  const q = quarterOf(iso);
  return q.year === ref.year && q.quarter === ref.quarter;
}

/** `oct–dic` */
export function quarterMonthsLabel(quarter: Quarter): string {
  const start = (quarter - 1) * 3;
  return `${MONTHS_SHORT[start]}–${MONTHS_SHORT[start + 2]}`;
}

/**
 * Last day to file the quarterly returns (130, 303, 420) in Spain:
 * the 20th of the month after the quarter, and 30 January for Q4.
 * Weekends and public holidays that move the deadline are not handled.
 */
export function filingDeadline({ year, quarter }: QuarterRef): string {
  if (quarter === 4) return toISODate(new Date(Date.UTC(year + 1, 0, 30)));
  return toISODate(new Date(Date.UTC(year, quarter * 3, 20)));
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}
