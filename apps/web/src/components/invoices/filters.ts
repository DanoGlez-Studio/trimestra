import { type Cents, type InvoiceStatus, type Quarter, quarterOf } from "@trimestra/core";
import type { InvoiceView } from "@/lib/data";

export interface InvoiceFiltersState {
  year: number | null;
  quarter: Quarter | null;
  clientId: string | null;
  status: InvoiceStatus | null;
  query: string;
}

export interface InvoiceSummary {
  count: number;
  invoiced: Cents;
  collected: Cents;
  pending: Cents;
  overdue: Cents;
}

export const INVOICE_STATUS_ORDER: readonly InvoiceStatus[] = [
  "draft",
  "issued",
  "partially_paid",
  "paid",
  "overdue",
  "void",
];

const VALID_STATUSES = new Set<string>(INVOICE_STATUS_ORDER);

export const EMPTY_INVOICE_FILTERS: InvoiceFiltersState = {
  year: null,
  quarter: null,
  clientId: null,
  status: null,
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

function parseStatus(raw: string | undefined): InvoiceStatus | null {
  if (!raw) return null;
  return VALID_STATUSES.has(raw) ? (raw as InvoiceStatus) : null;
}

/** Parses URL query parameters (Next.js searchParams or URLSearchParams) into filter state. */
export function parseInvoiceFilters(raw: RawSearchParams): InvoiceFiltersState {
  const clientRaw = readParam(raw, "client")?.trim();
  const queryRaw = readParam(raw, "q")?.trim();
  return {
    year: parseYear(readParam(raw, "year")),
    quarter: parseQuarter(readParam(raw, "quarter")),
    clientId: clientRaw ? clientRaw : null,
    status: parseStatus(readParam(raw, "status")),
    query: queryRaw ?? "",
  };
}

/** Serializes active filters into a shareable URLSearchParams object. */
export function toSearchParams(filters: InvoiceFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.query.trim();
  if (q) params.set("q", q);
  if (filters.year !== null) params.set("year", String(filters.year));
  if (filters.quarter !== null) params.set("quarter", `T${filters.quarter}`);
  if (filters.clientId) params.set("client", filters.clientId);
  if (filters.status) params.set("status", filters.status);
  return params;
}

export function hasActiveFilters(filters: InvoiceFiltersState): boolean {
  return (
    filters.year !== null ||
    filters.quarter !== null ||
    filters.clientId !== null ||
    filters.status !== null ||
    filters.query.trim().length > 0
  );
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matchesNonStatusFilters(invoice: InvoiceView, filters: InvoiceFiltersState, normalizedQuery: string): boolean {
  if (filters.year !== null || filters.quarter !== null) {
    const qRef = quarterOf(invoice.date);
    if (filters.year !== null && qRef.year !== filters.year) return false;
    if (filters.quarter !== null && qRef.quarter !== filters.quarter) return false;
  }
  if (filters.clientId !== null && invoice.clientId !== filters.clientId) {
    return false;
  }
  if (normalizedQuery) {
    const matchesNumber = normalizeSearchText(invoice.number).includes(normalizedQuery);
    const matchesClient = normalizeSearchText(invoice.client.name).includes(normalizedQuery);
    if (!matchesNumber && !matchesClient) return false;
  }
  return true;
}

/** Pure filter function for invoices by year, quarter, client, status and search text. */
export function filterInvoices(invoices: readonly InvoiceView[], filters: InvoiceFiltersState): InvoiceView[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  return invoices.filter((invoice) => {
    if (!matchesNonStatusFilters(invoice, filters, normalizedQuery)) return false;
    if (filters.status !== null && invoice.displayStatus !== filters.status) return false;
    return true;
  });
}

/** Counts invoices per status under the current non-status filters. */
export function countInvoicesByStatus(
  invoices: readonly InvoiceView[],
  filters: InvoiceFiltersState,
): Record<"all" | InvoiceStatus, number> {
  const counts: Record<"all" | InvoiceStatus, number> = {
    all: 0,
    draft: 0,
    issued: 0,
    partially_paid: 0,
    paid: 0,
    overdue: 0,
    void: 0,
  };
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  for (const invoice of invoices) {
    if (!matchesNonStatusFilters(invoice, filters, normalizedQuery)) continue;
    counts.all += 1;
    counts[invoice.displayStatus] += 1;
  }
  return counts;
}

/** Computes invoiced, collected, pending and overdue totals in cents for the given invoices. */
export function summarizeInvoices(invoices: readonly InvoiceView[]): InvoiceSummary {
  let invoiced = 0;
  let collected = 0;
  let pending = 0;
  let overdue = 0;

  for (const invoice of invoices) {
    if (invoice.displayStatus === "draft" || invoice.displayStatus === "void") continue;
    invoiced += invoice.totals.total;
    collected += Math.min(invoice.paid, invoice.totals.total);
    if (invoice.displayStatus === "overdue") {
      overdue += invoice.due;
    } else {
      pending += invoice.due;
    }
  }

  return {
    count: invoices.length,
    invoiced,
    collected,
    pending,
    overdue,
  };
}

/** Distinct invoice years (including the reference year), sorted newest first. */
export function getAvailableYears(invoices: readonly InvoiceView[], todayIso: string): number[] {
  const years = new Set<number>([quarterOf(todayIso).year]);
  for (const invoice of invoices) {
    years.add(quarterOf(invoice.date).year);
  }
  return Array.from(years).sort((a, b) => b - a);
}

/** Short label describing the selected period for the "Facturado" summary card. */
export function formatPeriodLabel(filters: InvoiceFiltersState): string {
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
