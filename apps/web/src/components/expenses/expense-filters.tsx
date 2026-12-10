"use client";

import { type Quarter } from "@trimestra/core";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  type DeductibleFilter,
  type ExpenseFiltersState,
  hasActiveFilters,
  parseExpenseFilters,
  toSearchParams,
} from "./filters";

const QUARTERS: readonly { value: Quarter | null; label: string }[] = [
  { value: null, label: "Todos" },
  { value: 1, label: "T1" },
  { value: 2, label: "T2" },
  { value: 3, label: "T3" },
  { value: 4, label: "T4" },
];

export function ExpenseFilters({
  categories,
  years,
}: {
  categories: readonly string[];
  years: readonly number[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseExpenseFilters(searchParams);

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

  function commitFilters(patch: Partial<ExpenseFiltersState>) {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const currentQuery = inputRef.current ? inputRef.current.value.trim() : filters.query;
    const next: ExpenseFiltersState = {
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

  const active = hasActiveFilters(filters);

  return (
    <section aria-label="Filtros de gastos" className="flex flex-wrap items-center gap-2.5">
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
        <span className="sr-only">Buscar por proveedor</span>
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
          placeholder="Buscar por proveedor"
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
        <span>Categoría</span>
        <select
          aria-label="Categoría"
          value={filters.category ?? ""}
          onChange={(e) => {
            const val = e.currentTarget.value;
            commitFilters({ category: val || null });
          }}
          className="min-h-[42px] max-w-[240px] rounded border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-action"
        >
          <option value="">Todas</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5 text-[13px] text-muted">
        <span>Deducible</span>
        <select
          aria-label="Deducible"
          value={filters.deductible ?? ""}
          onChange={(e) => {
            const val = e.currentTarget.value as DeductibleFilter | "";
            commitFilters({ deductible: val || null });
          }}
          className="min-h-[42px] rounded border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-action"
        >
          <option value="">Todos</option>
          <option value="yes">Sí</option>
          <option value="no">No</option>
        </select>
      </label>

      {active && (
        <Button variant="ghost" onClick={handleClear} className="min-h-[42px] text-[13px]">
          Limpiar filtros
        </Button>
      )}
    </section>
  );
}
