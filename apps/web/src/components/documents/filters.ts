import { type Quarter } from "@trimestra/core";
import {
  DOCUMENT_KIND_ORDER,
  type DocumentEntry,
  type DocumentKind,
} from "./archive";

export type DocumentViewMode = "list" | "grid";

export interface DocumentFiltersState {
  year: number | null;
  quarter: Quarter | null;
  clientId: string | null;
  type: DocumentKind | null;
  query: string;
  view: DocumentViewMode;
}

export const EMPTY_DOCUMENT_FILTERS: DocumentFiltersState = {
  year: null,
  quarter: null,
  clientId: null,
  type: null,
  query: "",
  view: "list",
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

function parseType(raw: string | undefined): DocumentKind | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  return DOCUMENT_KIND_ORDER.includes(normalized as DocumentKind)
    ? (normalized as DocumentKind)
    : null;
}

function parseView(raw: string | undefined): DocumentViewMode {
  if (!raw) return "list";
  const normalized = raw.trim().toLowerCase();
  return normalized === "grid" ? "grid" : "list";
}

/** Parses URL query parameters into document filter state. */
export function parseDocumentFilters(raw: RawSearchParams): DocumentFiltersState {
  const clientRaw = readParam(raw, "client")?.trim();
  const queryRaw = readParam(raw, "q")?.trim();
  return {
    year: parseYear(readParam(raw, "year")),
    quarter: parseQuarter(readParam(raw, "quarter")),
    clientId: clientRaw ? clientRaw : null,
    type: parseType(readParam(raw, "type")),
    query: queryRaw ?? "",
    view: parseView(readParam(raw, "view")),
  };
}

/** Serializes active filters into URLSearchParams. */
export function toSearchParams(filters: DocumentFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.query.trim();
  if (q) params.set("q", q);
  if (filters.year !== null) params.set("year", String(filters.year));
  if (filters.quarter !== null) params.set("quarter", `T${filters.quarter}`);
  if (filters.clientId) params.set("client", filters.clientId);
  if (filters.type) params.set("type", filters.type);
  if (filters.view !== "list") params.set("view", filters.view);
  return params;
}

export function hasActiveFilters(filters: DocumentFiltersState): boolean {
  return (
    filters.year !== null ||
    filters.quarter !== null ||
    filters.clientId !== null ||
    filters.type !== null ||
    filters.query.trim().length > 0
  );
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Pure filter for the document archive by year, quarter, client, type and search. */
export function filterDocuments(
  documents: readonly DocumentEntry[],
  filters: DocumentFiltersState,
): DocumentEntry[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  return documents.filter((doc) => {
    if (filters.year !== null && doc.year !== filters.year) return false;
    if (filters.quarter !== null && doc.quarter !== filters.quarter) return false;
    if (filters.clientId !== null && doc.clientId !== filters.clientId) return false;
    if (filters.type !== null && doc.kind !== filters.type) return false;
    if (normalizedQuery) {
      const haystack = normalizeSearchText(`${doc.name} ${doc.linkedLabel}`);
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

/** Breadcrumb crumbs for the current period selection. */
export function formatDocumentBreadcrumb(filters: DocumentFiltersState): string[] {
  const crumbs = ["Documentos"];
  if (filters.year !== null) crumbs.push(String(filters.year));
  if (filters.quarter !== null) crumbs.push(`T${filters.quarter}`);
  return crumbs;
}
