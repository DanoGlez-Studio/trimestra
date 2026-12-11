"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Client } from "@/lib/data";
import {
  type ClientFiltersState,
  type ClientKindFilter,
  clientMatchesFilters,
  hasActiveClientFilters,
  parseClientFilters,
  toClientSearchParams,
} from "./filters";

const KIND_OPTIONS: readonly { value: ClientKindFilter | null; label: string; countKey: "all" | ClientKindFilter }[] = [
  { value: null, label: "Todos", countKey: "all" },
  { value: "empresa", label: "Empresas", countKey: "empresa" },
  { value: "particular", label: "Particulares", countKey: "particular" },
];

export function ClientFilters({
  clients,
  kindCounts,
}: {
  clients: readonly Client[];
  kindCounts: Record<"all" | ClientKindFilter, number>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseClientFilters(searchParams);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync the uncontrolled search input when the URL changes externally (e.g. "Limpiar filtros" or browser navigation).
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

  function commitFilters(patch: Partial<Pick<ClientFiltersState, "query" | "kind">>) {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const currentQuery = inputRef.current ? inputRef.current.value.trim() : filters.query;
    const nextFilters = {
      query: currentQuery,
      kind: filters.kind,
      ...patch,
    };

    const selectedStillMatches =
      filters.selectedId !== null &&
      clients.some((c) => c.id === filters.selectedId && clientMatchesFilters(c, nextFilters));

    const qs = toClientSearchParams({
      ...nextFilters,
      selectedId: selectedStillMatches ? filters.selectedId : null,
    }).toString();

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
    const qs = toClientSearchParams({
      query: "",
      kind: null,
      selectedId: filters.selectedId,
    }).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const active = hasActiveClientFilters(filters);

  return (
    <div className="flex flex-col gap-3 border-b border-border p-4">
      <label className="flex min-h-[42px] items-center gap-2 rounded border border-border-strong bg-surface px-3 text-muted focus-within:border-action">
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
        <span className="sr-only">Buscar clientes</span>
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
          placeholder="Buscar por nombre o NIF"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
        />
      </label>

      <div
        role="group"
        aria-label="Tipo de cliente"
        className="grid grid-cols-3 gap-0.5 rounded bg-surface-muted p-[3px] text-[13px] font-medium"
      >
        {KIND_OPTIONS.map((option) => {
          const isSelected = filters.kind === option.value;
          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => commitFilters({ kind: option.value })}
              className={`min-h-9 cursor-pointer truncate rounded-sm px-2 py-1.5 transition-colors ${
                isSelected ? "bg-surface text-ink shadow-xs" : "bg-transparent text-muted hover:text-ink"
              }`}
            >
              {option.label} <span className="font-normal">{kindCounts[option.countKey]}</span>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            {kindCounts[filters.kind ?? "all"]}{" "}
            {kindCounts[filters.kind ?? "all"] === 1 ? "resultado" : "resultados"}
          </span>
          <button
            type="button"
            onClick={handleClear}
            className="cursor-pointer font-medium text-link hover:underline"
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  );
}
