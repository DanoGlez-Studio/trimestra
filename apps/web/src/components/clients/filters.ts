import { type Cents, computeInvoiceTotals, findRate, type TaxRegion } from "@trimestra/core";
import type { Client, InvoiceView, Quote } from "@/lib/data";

export type ClientKindFilter = "empresa" | "particular";

export interface ClientFiltersState {
  query: string;
  kind: ClientKindFilter | null;
  selectedId: string | null;
}

export interface ClientMetrics {
  invoicedBase: Cents;
  pending: Cents;
  invoiceCount: number;
  activeInvoiceCount: number;
  overdueCount: number;
}

export interface ClientWithMetrics {
  client: Client;
  initials: string;
  metrics: ClientMetrics;
  invoices: InvoiceView[];
}

export interface QuoteView extends Quote {
  base: Cents;
  total: Cents;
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

function parseKind(raw: string | undefined): ClientKindFilter | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "empresa" || normalized === "company") return "empresa";
  if (normalized === "particular" || normalized === "individual") return "particular";
  return null;
}

/** Parses URL query parameters (Next.js searchParams or URLSearchParams) into client screen state. */
export function parseClientFilters(raw: RawSearchParams): ClientFiltersState {
  const queryRaw = readParam(raw, "q")?.trim();
  const idRaw = readParam(raw, "id")?.trim();
  return {
    query: queryRaw ?? "",
    kind: parseKind(readParam(raw, "kind")),
    selectedId: idRaw ? idRaw : null,
  };
}

/** Serializes client filters and optional selection into URLSearchParams. */
export function toClientSearchParams(filters: ClientFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.query.trim();
  if (q) params.set("q", q);
  if (filters.kind) params.set("kind", filters.kind);
  if (filters.selectedId) params.set("id", filters.selectedId);
  return params;
}

/** Builds a `/app/clientes` URL preserving active filters and selected client. */
export function buildClientsHref(filters: ClientFiltersState): string {
  const qs = toClientSearchParams(filters).toString();
  return qs ? `/app/clientes?${qs}` : "/app/clientes";
}

export function hasActiveClientFilters(filters: ClientFiltersState): boolean {
  return filters.query.trim().length > 0 || filters.kind !== null;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const SKIPPED_INITIAL_WORDS = new Set(["de", "del", "la", "las", "los", "el", "y", "s.l.", "s.l.p.", "s.a.", "sl", "slp", "sa"]);

/** Derives 2 uppercase initials from a client name for the list avatar. */
export function clientInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const significant = words.filter((w) => !SKIPPED_INITIAL_WORDS.has(w.toLowerCase()));
  const pool = significant.length >= 2 ? significant : words;
  if (pool.length >= 2) {
    return `${pool[0][0]}${pool[1][0]}`.toUpperCase();
  }
  const single = pool[0] ?? "";
  return single.slice(0, 2).toUpperCase() || "CL";
}

export function clientKindLabel(kind: Client["kind"]): string {
  return kind === "company" ? "Empresa" : "Particular";
}

function matchesKindFilter(client: Client, kind: ClientKindFilter | null): boolean {
  if (kind === null) return true;
  return kind === "empresa" ? client.kind === "company" : client.kind === "individual";
}

function matchesQuery(client: Client, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  return (
    normalizeSearchText(client.name).includes(normalizedQuery) ||
    normalizeSearchText(client.nif).includes(normalizedQuery) ||
    normalizeSearchText(client.email).includes(normalizedQuery)
  );
}

/** Aggregates invoiced base (excluding draft/void) and pending due per client. */
export function summarizeClients(
  clients: readonly Client[],
  invoices: readonly InvoiceView[],
): ClientWithMetrics[] {
  const invoicesByClient = new Map<string, InvoiceView[]>();
  for (const invoice of invoices) {
    const list = invoicesByClient.get(invoice.clientId);
    if (list) {
      list.push(invoice);
    } else {
      invoicesByClient.set(invoice.clientId, [invoice]);
    }
  }

  return clients.map((client) => {
    const clientInvoices = invoicesByClient.get(client.id) ?? [];
    let invoicedBase = 0;
    let pending = 0;
    let activeInvoiceCount = 0;
    let overdueCount = 0;

    for (const invoice of clientInvoices) {
      if (invoice.displayStatus === "draft" || invoice.displayStatus === "void") continue;
      activeInvoiceCount += 1;
      invoicedBase += invoice.totals.base;
      pending += invoice.due;
      if (invoice.displayStatus === "overdue") {
        overdueCount += 1;
      }
    }

    return {
      client,
      initials: clientInitials(client.name),
      metrics: {
        invoicedBase,
        pending,
        invoiceCount: clientInvoices.length,
        activeInvoiceCount,
        overdueCount,
      },
      invoices: clientInvoices,
    };
  });
}

/** Returns true when a client satisfies the search query and kind filter. */
export function clientMatchesFilters(
  client: Client,
  filters: Pick<ClientFiltersState, "query" | "kind">,
): boolean {
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  return matchesKindFilter(client, filters.kind) && matchesQuery(client, normalizedQuery);
}

/** Filters clients by search text (name, NIF, email) and kind (`empresa`/`particular`). */
export function filterClients(
  clients: readonly ClientWithMetrics[],
  filters: Pick<ClientFiltersState, "query" | "kind">,
): ClientWithMetrics[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());
  return clients.filter(
    ({ client }) => matchesKindFilter(client, filters.kind) && matchesQuery(client, normalizedQuery),
  );
}

/** Counts clients per kind under the active search query. */
export function countClientsByKind(
  clients: readonly ClientWithMetrics[],
  query: string,
): Record<"all" | ClientKindFilter, number> {
  const counts: Record<"all" | ClientKindFilter, number> = {
    all: 0,
    empresa: 0,
    particular: 0,
  };
  const normalizedQuery = normalizeSearchText(query.trim());
  for (const { client } of clients) {
    if (!matchesQuery(client, normalizedQuery)) continue;
    counts.all += 1;
    counts[client.kind === "company" ? "empresa" : "particular"] += 1;
  }
  return counts;
}

/** Resolves the active client from `?id=`, defaulting to the first visible client. */
export function resolveSelectedClient(
  filteredClients: readonly ClientWithMetrics[],
  selectedId: string | null,
): ClientWithMetrics | null {
  if (filteredClients.length === 0) return null;
  if (selectedId) {
    const match = filteredClients.find((item) => item.client.id === selectedId);
    if (match) return match;
  }
  return filteredClients[0];
}

/** Computes totals for quotes belonging to a client, sorted newest first. */
export function getClientQuotes(
  quotes: readonly Quote[],
  clientId: string,
  region: TaxRegion,
): QuoteView[] {
  return quotes
    .filter((q) => q.clientId === clientId)
    .map((quote) => {
      const rate = findRate(region, quote.taxRateId);
      const totals = computeInvoiceTotals({
        lines: quote.lines,
        taxPercent: rate.percent,
        irpfPercent: quote.irpfPercent,
      });
      return {
        ...quote,
        base: totals.base,
        total: totals.total,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
