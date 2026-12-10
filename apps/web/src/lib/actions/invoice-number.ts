import { formatInvoiceNumber } from "@trimestra/core";

/**
 * Next number of the yearly series, given the numbers already issued that
 * year (`0011-26`, …). Numbers that do not follow the pattern are ignored.
 */
export function nextInvoiceNumber(existing: (string | null)[], year: number): string {
  const suffix = `-${String(year % 100).padStart(2, "0")}`;
  let max = 0;
  for (const number of existing) {
    if (!number || !number.endsWith(suffix)) continue;
    const sequence = Number(number.slice(0, -suffix.length));
    if (Number.isInteger(sequence) && sequence > max) max = sequence;
  }
  return formatInvoiceNumber(max + 1, year);
}
