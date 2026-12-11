import { formatInvoiceNumber } from "@trimestra/core";

/**
 * Next number of the yearly series, given the numbers already issued that
 * year (`0011-26`, …). Numbers that do not follow the pattern are ignored.
 * `first` is the number to start from when the series comes from elsewhere; it
 * only counts for its own year and never goes back below an issued number.
 */
export function nextInvoiceNumber(existing: (string | null)[], year: number, first: string | null = null): string {
  const suffix = `-${String(year % 100).padStart(2, "0")}`;
  const sequenceOf = (number: string | null) =>
    number?.endsWith(suffix) ? Number(number.slice(0, -suffix.length)) : NaN;
  const start = sequenceOf(first);
  let max = Number.isInteger(start) && start > 0 ? start - 1 : 0;
  for (const number of existing) {
    const sequence = sequenceOf(number);
    if (Number.isInteger(sequence) && sequence > max) max = sequence;
  }
  return formatInvoiceNumber(max + 1, year);
}
