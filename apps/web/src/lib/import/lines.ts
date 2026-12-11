import { formatEUR, lineTotal, type Cents, type InvoiceLine } from "@trimestra/core";
import { cellCents, cellHours, cellNumber, type Cell } from "./cells";

const round3 = (value: number) => Math.round(value * 1000) / 1000;

/**
 * One line of an invoice or quote. The amount written in the file wins: when
 * quantity × price only differs by rounding, the line is kept as one unit of
 * that amount, so the document never changes by a cent.
 */
export function buildLine(
  description: string,
  cells: { quantity?: Cell; unitPrice?: Cell; total?: Cell },
): { line: InvoiceLine; notice?: string } | null {
  const total = cellCents(cells.total);
  const price = cellCents(cells.unitPrice);
  if (total === null && price === null) return null;

  let quantity = cellHours(cells.quantity) ?? cellNumber(cells.quantity) ?? 1;
  if (total === null) return { line: { description, quantity: round3(quantity), unitPrice: price! } };
  const whole = (text = description): InvoiceLine => ({ description: text, quantity: 1, unitPrice: total });
  if (price === null) return { line: whole() };

  const gap = (q: number): Cents => Math.abs(lineTotal({ description, quantity: round3(q), unitPrice: price }) - total);
  // A time that was read as a number is a fraction of a day: 0.5 is 12 hours.
  if (gap(quantity) > 2 && gap(quantity * 24) <= 2) quantity *= 24;
  const line = { description, quantity: round3(quantity), unitPrice: price };
  if (gap(quantity) === 0) return { line };
  if (gap(quantity) <= 2) {
    return { line: whole(`${description} (${String(line.quantity).replace(".", ",")} × ${formatEUR(price)})`) };
  }
  return { line, notice: `En «${description}», la cantidad por el precio no da el total de la línea.` };
}
