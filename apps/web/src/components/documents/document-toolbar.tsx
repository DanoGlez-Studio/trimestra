"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  type DocumentFiltersState,
  type DocumentViewMode,
  hasActiveFilters,
  parseDocumentFilters,
  toSearchParams,
} from "./filters";

export function DocumentToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseDocumentFilters(searchParams);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  function commitFilters(patch: Partial<DocumentFiltersState>) {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const currentQuery = inputRef.current ? inputRef.current.value.trim() : filters.query;
    const next: DocumentFiltersState = {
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

  function setView(view: DocumentViewMode) {
    commitFilters({ view });
  }

  function handleClear() {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    const qs = toSearchParams({ ...filters, query: "", year: null, quarter: null, clientId: null, type: null }).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const active = hasActiveFilters(filters);

  return (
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
        <span className="sr-only">Buscar en todos los documentos</span>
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
          placeholder="Buscar en todos los documentos"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
        />
      </label>

      <div
        role="group"
        aria-label="Vista"
        className="flex gap-0.5 rounded bg-surface-muted p-[3px] text-[13px] font-medium"
      >
        {(
          [
            { value: "list" as const, label: "Lista" },
            { value: "grid" as const, label: "Cuadrícula" },
          ] as const
        ).map((option) => {
          const selected = filters.view === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setView(option.value)}
              className={`min-h-9 cursor-pointer rounded-sm px-3 py-1.5 transition-colors ${
                selected ? "bg-surface text-ink shadow-xs" : "bg-transparent text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {active && (
        <button
          type="button"
          onClick={handleClear}
          className="min-h-[42px] cursor-pointer rounded px-2 text-[13px] font-medium text-link"
        >
          Limpiar filtros
        </button>
      )}
    </div>
  );
}
