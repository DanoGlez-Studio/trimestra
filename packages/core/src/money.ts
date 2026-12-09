/**
 * Money is always stored as integer cents to avoid floating-point errors.
 */
export type Cents = number;

export function toCents(euros: number): Cents {
  return Math.round(euros * 100);
}

export function fromCents(cents: Cents): number {
  return cents / 100;
}

/**
 * Formats cents in Spanish style: `1.140,97 €`.
 *
 * `Intl.NumberFormat('es-ES')` is not used on purpose: it does not group
 * four-digit numbers (it prints `1140,97 €`), while invoices and the design
 * always use a thousands separator.
 */
export function formatEUR(cents: Cents, options: { symbol?: boolean } = {}): string {
  const { symbol = true } = options;
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const integer = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const decimals = (abs % 100).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${integer},${decimals}${symbol ? " €" : ""}`;
}

/** Parses Spanish-formatted input such as `1.140,97` or `1140.97` into cents. */
export function parseEUR(input: string): Cents | null {
  const cleaned = input.replace(/[€\s]/g, "");
  if (!cleaned) return null;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return toCents(Number(normalized));
}

/** Applies a percentage (e.g. 7 for 7 %) to an amount, rounding half away from zero. */
export function percentOf(cents: Cents, percent: number): Cents {
  const value = (cents * percent) / 100;
  return Math.sign(value) * Math.round(Math.abs(value));
}
