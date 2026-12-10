"use client";

import { type Quarter } from "@trimestra/core";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Client } from "@/lib/data";
import {
  DOCUMENT_KIND_FOLDER_LABEL,
  DOCUMENT_KIND_ORDER,
  type DocumentKind,
} from "./archive";
import {
  type DocumentFiltersState,
  parseDocumentFilters,
  toSearchParams,
} from "./filters";

const QUARTERS: readonly Quarter[] = [1, 2, 3, 4];

export function DocumentTree({
  years,
  clients,
  currentYear,
}: {
  years: readonly number[];
  clients: readonly Client[];
  currentYear: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseDocumentFilters(searchParams);

  const initiallyExpanded = filters.year ?? currentYear;
  const [expandedYears, setExpandedYears] = useState<Set<number>>(
    () => new Set(years.includes(initiallyExpanded) ? [initiallyExpanded] : years.slice(0, 1)),
  );

  function commitFilters(patch: Partial<DocumentFiltersState>) {
    const next: DocumentFiltersState = { ...filters, ...patch };
    const qs = toSearchParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleYearExpanded(year: number) {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  }

  function selectYear(year: number | null) {
    if (year !== null) {
      setExpandedYears((prev) => new Set(prev).add(year));
    }
    commitFilters({ year, quarter: null });
  }

  function selectQuarter(year: number, quarter: Quarter) {
    setExpandedYears((prev) => new Set(prev).add(year));
    const same = filters.year === year && filters.quarter === quarter;
    commitFilters(same ? { year: null, quarter: null } : { year, quarter });
  }

  function selectClient(clientId: string | null) {
    commitFilters({ clientId: filters.clientId === clientId ? null : clientId });
  }

  function selectType(type: DocumentKind | null) {
    commitFilters({ type: filters.type === type ? null : type });
  }

  return (
    <aside
      aria-label="Árbol de documentos"
      className="flex flex-[0_1_240px] flex-col gap-0.5 rounded border border-border bg-surface p-3 text-sm"
    >
      <span className="px-2 py-1.5 text-xs uppercase tracking-[0.04em] text-muted">Por año y trimestre</span>
      {years.map((year) => {
        const expanded = expandedYears.has(year);
        const yearSelected = filters.year === year && filters.quarter === null;
        return (
          <div key={year} className="flex flex-col">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={expanded ? `Contraer ${year}` : `Expandir ${year}`}
                onClick={() => toggleYearExpanded(year)}
                className="flex size-8 cursor-pointer items-center justify-center rounded text-muted hover:bg-surface-muted hover:text-ink"
              >
                {expanded ? "▾" : "▸"}
              </button>
              <button
                type="button"
                aria-pressed={yearSelected}
                onClick={() => selectYear(yearSelected ? null : year)}
                className={`min-h-9 flex-1 cursor-pointer rounded px-2 py-2 text-left transition-colors ${
                  yearSelected
                    ? "border-l-2 border-action bg-[var(--chip-info-bg)] font-semibold text-ink"
                    : "text-ink hover:bg-surface-muted"
                }`}
              >
                {year}
              </button>
            </div>
            {expanded &&
              QUARTERS.map((quarter) => {
                const selected = filters.year === year && filters.quarter === quarter;
                return (
                  <button
                    key={`${year}-T${quarter}`}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectQuarter(year, quarter)}
                    className={`min-h-8 cursor-pointer rounded py-1.5 pl-8 pr-2 text-left transition-colors ${
                      selected
                        ? "border-l-2 border-action bg-[var(--chip-info-bg)] font-semibold text-ink"
                        : "text-ink hover:bg-surface-muted"
                    }`}
                  >
                    T{quarter}
                  </button>
                );
              })}
          </div>
        );
      })}

      <span className="mt-2 px-2 py-1.5 text-xs uppercase tracking-[0.04em] text-muted">Por cliente</span>
      {clients.length === 0 ? (
        <span className="px-2 py-2 text-muted">Sin clientes vinculados</span>
      ) : (
        clients.map((client) => {
          const selected = filters.clientId === client.id;
          return (
            <button
              key={client.id}
              type="button"
              aria-pressed={selected}
              onClick={() => selectClient(client.id)}
              className={`min-h-9 cursor-pointer rounded px-2 py-2 text-left transition-colors ${
                selected
                  ? "border-l-2 border-action bg-[var(--chip-info-bg)] font-semibold text-ink"
                  : "text-ink hover:bg-surface-muted"
              }`}
            >
              {client.name}
            </button>
          );
        })
      )}

      <span className="mt-2 px-2 py-1.5 text-xs uppercase tracking-[0.04em] text-muted">Por tipo</span>
      {DOCUMENT_KIND_ORDER.map((kind) => {
        const selected = filters.type === kind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={selected}
            onClick={() => selectType(kind)}
            className={`min-h-9 cursor-pointer rounded px-2 py-2 text-left transition-colors ${
              selected
                ? "border-l-2 border-action bg-[var(--chip-info-bg)] font-semibold text-ink"
                : "text-ink hover:bg-surface-muted"
            }`}
          >
            {DOCUMENT_KIND_FOLDER_LABEL[kind]}
          </button>
        );
      })}
    </aside>
  );
}
