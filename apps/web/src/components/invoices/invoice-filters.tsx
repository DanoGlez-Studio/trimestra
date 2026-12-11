"use client";

import { INVOICE_STATUS_LABEL, type InvoiceStatus, type Quarter } from "@trimestra/core";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Client } from "@/lib/data";
import {
  hasActiveFilters,
  INVOICE_STATUS_ORDER,
  type InvoiceFiltersState,
  parseInvoiceFilters,
  toSearchParams,
} from "./filters";

const QUARTERS: readonly { value: Quarter | null; label: string }[] = [
  { value: null, label: "Todos" },
  { value: 1, label: "T1" },
  { value: 2, label: "T2" },
  { value: 3, label: "T3" },
  { value: 4, label: "T4" },
];

export function InvoiceFilters({
  clients,
  years,
  statusCounts,
}: {
  clients: readonly Client[];
  years: readonly number[];
  statusCounts: Record<"all" | InvoiceStatus, number>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseInvoiceFilters(searchParams);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync the uncontrolled search input when URL changes externally (e.g. "Limpiar filtros" or browser navigation).
  useEffect(() => {
    if (debounceRef.current === null && inputRef.current && inputRef.current.value !== filters.query) {
      inputRef.current.value = filters.query;
    }
  }, [filters.query]);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  function commitFilters(patch: Partial<InvoiceFiltersState>) {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const currentQuery = inputRef.current ? inputRef.current.value.trim() : filters.query;
    const next: InvoiceFiltersState = {
      ...filters,
      query: currentQuery,
      ...patch,
    };
    const qs = toSearchParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleSearchChange(value: string) {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      commitFilters({ query: value.trim() });
    }, 180);
  }

  function handleClear() {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    router.replace(pathname, { scroll: false });
  }

  const sortedClients = [...clients].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const active = hasActiveFilters(filters);

  return (
    <section aria-label="Filtros de facturas" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex min-h-[42px] flex-[1_1_260px] items-center gap-2 rounded border border-border-strong bg-surface px-3 text-muted focus-within:border-action">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <span className="sr-only">Buscar por número o cliente</span>
          <input
            ref={inputRef}
            type="search"
            defaultValue={filters.query}
            onChange={(e) => handleSearchChange(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitFilters({ query: e.currentTarget.value.trim() });
              }
            }}
            placeholder="Buscar por número o cliente"
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
          />
        </label>

        <label className="flex items-center gap-1.5 text-[13px] text-muted">
          <span>Año</span>
          <select
            aria-label="Año"
            value={filters.year !== null ? String(filters.year) : ""}
            onChange={(e) => {
              const val = e.currentTarget.value;
              commitFilters({ year: val ? Number(val) : null });
            }}
            className="min-h-[42px] rounded border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-action"
          >
            <option value="">Todos</option>
            {years.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>
        </label>

        <div
          role="group"
          aria-label="Trimestre"
          className="flex gap-0.5 rounded bg-surface-muted p-[3px] text-[13px] font-medium"
        >
          {QUARTERS.map((q) => {
            const isSelected = filters.quarter === q.value;
            return (
              <button
                key={q.label}
                type="button"
                aria-pressed={isSelected}
                onClick={() => commitFilters({ quarter: q.value })}
                className={`min-h-9 cursor-pointer rounded-sm px-3 py-1.5 transition-colors ${
                  isSelected ? "bg-surface text-ink shadow-xs" : "bg-transparent text-muted hover:text-ink"
                }`}
              >
                {q.label}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-1.5 text-[13px] text-muted">
          <span>Cliente</span>
          <select
            aria-label="Cliente"
            value={filters.clientId ?? ""}
            onChange={(e) => {
              const val = e.currentTarget.value;
              commitFilters({ clientId: val || null });
            }}
            className="min-h-[42px] max-w-[240px] rounded border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-action"
          >
            <option value="">Todos</option>
            {sortedClients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>

        {active && (
          <Button variant="ghost" onClick={handleClear} className="min-h-[42px] text-[13px]">
            Limpiar filtros
          </Button>
        )}
      </div>

      <div role="group" aria-label="Estado" className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={filters.status === null}
          onClick={() => commitFilters({ status: null })}
          className={`min-h-9 cursor-pointer rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
            filters.status === null
              ? "border-ink bg-ink font-medium text-surface"
              : "border-border-strong bg-surface text-ink hover:border-ink/40"
          }`}
        >
          Todas <span className="opacity-90">{statusCounts.all}</span>
        </button>

        {INVOICE_STATUS_ORDER.map((status) => {
          const isSelected = filters.status === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isSelected}
              onClick={() => commitFilters({ status: isSelected ? null : status })}
              className={`min-h-9 cursor-pointer rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                isSelected
                  ? "border-ink bg-ink font-medium text-surface"
                  : "border-border-strong bg-surface text-ink hover:border-ink/40"
              }`}
            >
              {INVOICE_STATUS_LABEL[status]} <span className="opacity-90">{statusCounts[status]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
