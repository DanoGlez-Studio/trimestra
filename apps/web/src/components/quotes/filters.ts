import {
  computeInvoiceTotals,
  findRate,
  type Cents,
  type InvoiceTotals,
  type QuoteStatus,
} from "@trimestra/core";
import type { Client, Profile, Quote } from "@/lib/data";

export interface QuoteView extends Quote {
  client: Client;
  totals: InvoiceTotals;
}

export interface QuoteFiltersState {
  clientId: string | null;
  status: QuoteStatus | null;
  query: string;
}

export interface QuoteSummary {
  sentPending: number;
  sentPendingAmount: Cents;
  accepted: number;
  acceptedAmount: Cents;
  /** Percentage 0–100, or null when there is no basis to compute it. */
  conversionRate: number | null;
}

export const QUOTE_STATUS_ORDER: readonly QuoteStatus[] = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
];

const VALID_STATUSES = new Set<string>(QUOTE_STATUS_ORDER);

export const EMPTY_QUOTE_FILTERS: QuoteFiltersState = {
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

function parseStatus(raw: string | undefined): QuoteStatus | null {
  if (!raw) return null;
  return VALID_STATUSES.has(raw) ? (raw as QuoteStatus) : null;
}

/** Parses URL query parameters into quote filter state. */
export function parseQuoteFilters(raw: RawSearchParams): QuoteFiltersState {
  const clientRaw = readParam(raw, "client")?.trim();
  const queryRaw = readParam(raw, "q")?.trim();
  return {
    clientId: clientRaw ? clientRaw : null,
    status: parseStatus(readParam(raw, "status")),
    query: queryRaw ?? "",
  };
}

/** Serializes active filters into a shareable URLSearchParams object. */
export function toSearchParams(filters: QuoteFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.query.trim();
  if (q) params.set("q", q);
  if (filters.clientId) params.set("client", filters.clientId);
  if (filters.status) params.set("status", filters.status);
  return params;
}

export function hasActiveFilters(filters: QuoteFiltersState): boolean {
  return filters.clientId !== null || filters.status !== null || filters.query.trim().length > 0;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matchesNonStatusFilters(quote: QuoteView, filters: QuoteFiltersState, normalizedQuery: string): boolean {
  if (filters.clientId !== null && quote.clientId !== filters.clientId) {
    return false;
  }
  if (normalizedQuery) {
    const matchesNumber = normalizeSearchText(quote.number).includes(normalizedQuery);
    const matchesClient = normalizeSearchText(quote.client.name).includes(normalizedQuery);
    if (!matchesNumber && !matchesClient) return false;
  }
  return true;
}

/** Joins quotes with clients and computes totals for the profile's tax region. */
export function toQuoteViews(
  quotes: readonly Quote[],
  clients: readonly Client[],
  profile: Profile,
): QuoteView[] {
  const byId = new Map(clients.map((c) => [c.id, c]));
  return quotes
    .map((quote) => {
      const client = byId.get(quote.clientId);
      if (!client) return null;
      const rate = findRate(profile.region, quote.taxRateId);
      const totals = computeInvoiceTotals({
        lines: quote.lines,
        taxPercent: rate.percent,
        irpfPercent: quote.irpfPercent,
      });
      return { ...quote, client, totals };
    })
    .filter((q): q is QuoteView => q !== null)
    .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number));
}

/** Pure filter function for quotes by client, status and search text. */
export function filterQuotes(quotes: readonly QuoteView[], filters: QuoteFiltersState): QuoteView[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  return quotes.filter((quote) => {
    if (!matchesNonStatusFilters(quote, filters, normalizedQuery)) return false;
    if (filters.status !== null && quote.status !== filters.status) return false;
    return true;
  });
}

/** Counts quotes per status under the current non-status filters. */
export function countQuotesByStatus(
  quotes: readonly QuoteView[],
  filters: QuoteFiltersState,
): Record<"all" | QuoteStatus, number> {
  const counts: Record<"all" | QuoteStatus, number> = {
    all: 0,
    draft: 0,
    sent: 0,
    accepted: 0,
    rejected: 0,
    expired: 0,
  };
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  for (const quote of quotes) {
    if (!matchesNonStatusFilters(quote, filters, normalizedQuery)) continue;
    counts.all += 1;
    counts[quote.status] += 1;
  }
  return counts;
}

/**
 * Summary KPIs for the filtered quotes: pending sends, accepted count/amount,
 * and conversion rate among non-draft quotes.
 */
export function summarizeQuotes(quotes: readonly QuoteView[]): QuoteSummary {
  let sentPending = 0;
  let sentPendingAmount = 0;
  let accepted = 0;
  let acceptedAmount = 0;
  let nonDraft = 0;

  for (const quote of quotes) {
    if (quote.status !== "draft") nonDraft += 1;
    if (quote.status === "sent") {
      sentPending += 1;
      sentPendingAmount += quote.totals.total;
    } else if (quote.status === "accepted") {
      accepted += 1;
      acceptedAmount += quote.totals.total;
    }
  }

  return {
    sentPending,
    sentPendingAmount,
    accepted,
    acceptedAmount,
    conversionRate: nonDraft > 0 ? Math.round((accepted / nonDraft) * 100) : null,
  };
}
