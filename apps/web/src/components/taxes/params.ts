import { type Quarter, quarterOf } from "@trimestra/core";

export interface TaxFiltersState {
  year: number;
  quarter: Quarter;
}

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

function parseYear(raw: string | undefined, fallback: number): number {
  if (!raw || !/^\d{4}$/.test(raw)) return fallback;
  const year = Number(raw);
  return Number.isInteger(year) ? year : fallback;
}

function parseQuarter(raw: string | undefined, fallback: Quarter): Quarter {
  if (!raw) return fallback;
  const normalized = raw.trim().toUpperCase().replace(/^T/, "");
  if (normalized === "1" || normalized === "2" || normalized === "3" || normalized === "4") {
    return Number(normalized) as Quarter;
  }
  return fallback;
}

/** Parses year/quarter from the URL; missing values fall back to today's quarter. */
export function parseTaxFilters(raw: RawSearchParams, today: string): TaxFiltersState {
  const defaults = quarterOf(today);
  return {
    year: parseYear(readParam(raw, "year"), defaults.year),
    quarter: parseQuarter(readParam(raw, "quarter"), defaults.quarter),
  };
}

export function toSearchParams(filters: TaxFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  params.set("year", String(filters.year));
  params.set("quarter", String(filters.quarter));
  return params;
}

/** Years available in the selector: today plus years that appear in the data. */
export function getAvailableYears(dates: readonly string[], today: string): number[] {
  const years = new Set<number>([quarterOf(today).year]);
  for (const iso of dates) {
    years.add(quarterOf(iso).year);
  }
  return [...years].sort((a, b) => b - a);
}
