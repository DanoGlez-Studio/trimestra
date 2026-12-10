import { type Cents, type Quarter, quarterOf } from "@trimestra/core";
import type { Expense } from "@/lib/data";

export type DeductibleFilter = "yes" | "no";

export interface ExpenseFiltersState {
  year: number | null;
  quarter: Quarter | null;
  category: string | null;
  deductible: DeductibleFilter | null;
  query: string;
}

export interface ExpenseSummary {
  count: number;
  total: Cents;
  deductible: Cents;
  taxSupported: Cents;
  missingReceipts: number;
}

export const EMPTY_EXPENSE_FILTERS: ExpenseFiltersState = {
  year: null,
  quarter: null,
  category: null,
  deductible: null,
  query: "",
};

export interface SearchParamsLike {
  get(name: string): string | null;
}

type RawSearchParams = Record<string, string | string[] | undefined> | SearchParamsLike;

function isSearchParamsLike(raw: RawSearchParams): raw is SearchParamsLike {
  return typeof (raw as SearchParamsLike).get === "function";
}

function readParam(raw: RawSearchParams, key: string): string | undefined {
  if (isSearchParamsLike(raw)) {
    return raw.get(key) ?? undefined;
  }
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

function parseYear(raw: string | undefined): number | null {
  if (!raw) return null;
  if (!/^\d{4}$/.test(raw)) return null;
  const year = Number(raw);
  return Number.isInteger(year) ? year : null;
}

function parseQuarter(raw: string | undefined): Quarter | null {
  if (!raw) return null;
  const normalized = raw.trim().toUpperCase().replace(/^T/, "");
  if (normalized === "1" || normalized === "2" || normalized === "3" || normalized === "4") {
    return Number(normalized) as Quarter;
  }
  return null;
}

function parseDeductible(raw: string | undefined): DeductibleFilter | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "yes" || normalized === "si" || normalized === "sí" || normalized === "1") {
    return "yes";
  }
  if (normalized === "no" || normalized === "0") {
    return "no";
  }
  return null;
}

/** Parses URL query parameters into expense filter state. */
export function parseExpenseFilters(raw: RawSearchParams): ExpenseFiltersState {
  const categoryRaw = readParam(raw, "category")?.trim();
  const queryRaw = readParam(raw, "q")?.trim();
  return {
    year: parseYear(readParam(raw, "year")),
    quarter: parseQuarter(readParam(raw, "quarter")),
    category: categoryRaw ? categoryRaw : null,
    deductible: parseDeductible(readParam(raw, "deductible")),
    query: queryRaw ?? "",
  };
}

/** Serializes active filters into URLSearchParams. */
export function toSearchParams(filters: ExpenseFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.query.trim();
  if (q) params.set("q", q);
  if (filters.year !== null) params.set("year", String(filters.year));
  if (filters.quarter !== null) params.set("quarter", `T${filters.quarter}`);
  if (filters.category) params.set("category", filters.category);
  if (filters.deductible) params.set("deductible", filters.deductible);
  return params;
}

export function hasActiveFilters(filters: ExpenseFiltersState): boolean {
  return (
    filters.year !== null ||
    filters.quarter !== null ||
    filters.category !== null ||
    filters.deductible !== null ||
    filters.query.trim().length > 0
  );
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Pure filter for expenses by year, quarter, category, deductible and supplier search. */
export function filterExpenses(expenses: readonly Expense[], filters: ExpenseFiltersState): Expense[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  return expenses.filter((expense) => {
    if (filters.year !== null || filters.quarter !== null) {
      const qRef = quarterOf(expense.date);
      if (filters.year !== null && qRef.year !== filters.year) return false;
      if (filters.quarter !== null && qRef.quarter !== filters.quarter) return false;
    }
    if (filters.category !== null && expense.category !== filters.category) return false;
    if (filters.deductible === "yes" && !expense.deductible) return false;
    if (filters.deductible === "no" && expense.deductible) return false;
    if (normalizedQuery && !normalizeSearchText(expense.supplier).includes(normalizedQuery)) {
      return false;
    }
    return true;
  });
}

/** Totals for the filtered period: overall, deductible, supported tax and missing receipts. */
export function summarizeExpenses(expenses: readonly Expense[]): ExpenseSummary {
  let total = 0;
  let deductible = 0;
  let taxSupported = 0;
  let missingReceipts = 0;

  for (const expense of expenses) {
    const lineTotal = expense.base + expense.tax;
    total += lineTotal;
    if (expense.deductible) {
      deductible += lineTotal;
      taxSupported += expense.tax;
    }
    if (expense.missingReceipt) {
      missingReceipts += 1;
    }
  }

  return {
    count: expenses.length,
    total,
    deductible,
    taxSupported,
    missingReceipts,
  };
}

/** Distinct expense years (including the reference year), newest first. */
export function getAvailableYears(expenses: readonly Expense[], todayIso: string): number[] {
  const years = new Set<number>([quarterOf(todayIso).year]);
  for (const expense of expenses) {
    years.add(quarterOf(expense.date).year);
  }
  return Array.from(years).sort((a, b) => b - a);
}

/** Distinct categories from the expense list, sorted alphabetically in Spanish. */
export function getAvailableCategories(expenses: readonly Expense[]): string[] {
  const categories = new Set<string>();
  for (const expense of expenses) {
    categories.add(expense.category);
  }
  return Array.from(categories).sort((a, b) => a.localeCompare(b, "es"));
}

/** Short label describing the selected period for summary tiles. */
export function formatPeriodLabel(filters: ExpenseFiltersState): string {
  if (filters.quarter !== null && filters.year !== null) {
    return `T${filters.quarter} ${filters.year}`;
  }
  if (filters.quarter !== null) {
    return `T${filters.quarter}`;
  }
  if (filters.year !== null) {
    return String(filters.year);
  }
  return "";
}
