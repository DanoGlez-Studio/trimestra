/**
 * Default expense categories offered to every workspace, merged with the
 * categories the user has already used. Deductibility is a hint only: it
 * depends on each case and should be checked with a tax adviser.
 */
export interface ExpenseCategory {
  name: string;
  deductibleByDefault: boolean;
}

export const DEFAULT_EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  { name: "Software y suscripciones", deductibleByDefault: true },
  { name: "Servidores y dominios", deductibleByDefault: true },
  { name: "Equipos informáticos", deductibleByDefault: true },
  { name: "Material de oficina", deductibleByDefault: true },
  { name: "Asesoría", deductibleByDefault: true },
  { name: "Seguridad Social", deductibleByDefault: true },
  { name: "Formación", deductibleByDefault: true },
  { name: "Publicidad y marketing", deductibleByDefault: true },
  { name: "Telefonía e internet", deductibleByDefault: true },
  { name: "Viajes", deductibleByDefault: true },
  { name: "Comidas", deductibleByDefault: false },
  { name: "Comisiones bancarias", deductibleByDefault: true },
  { name: "Seguros", deductibleByDefault: true },
  { name: "Alquiler", deductibleByDefault: true },
  { name: "Otros", deductibleByDefault: true },
];

/** Default categories first, then any custom ones already in use, without duplicates. */
export function mergeExpenseCategories(used: string[]): string[] {
  const names = DEFAULT_EXPENSE_CATEGORIES.map((c) => c.name);
  const custom = [...new Set(used.map((u) => u.trim()).filter(Boolean))].filter((u) => !names.includes(u));
  return [...names, ...custom.sort((a, b) => a.localeCompare(b, "es"))];
}

/** Suggested "deductible" value for a category; custom categories default to true. */
export function deductibleByDefaultFor(category: string): boolean {
  return DEFAULT_EXPENSE_CATEGORIES.find((c) => c.name === category)?.deductibleByDefault ?? true;
}
