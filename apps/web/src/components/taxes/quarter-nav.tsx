"use client";

import {
  filingDeadline,
  formatDate,
  type Quarter,
  quarterMonthsLabel,
  quarterOf,
} from "@trimestra/core";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parseTaxFilters, toSearchParams, type TaxFiltersState } from "./params";

const QUARTERS: readonly Quarter[] = [1, 2, 3, 4];

export function QuarterNav({
  years,
  today,
}: {
  years: readonly number[];
  today: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseTaxFilters(searchParams, today);
  const todayRef = quarterOf(today);

  function commit(patch: Partial<TaxFiltersState>) {
    const next: TaxFiltersState = { ...filters, ...patch };
    const qs = toSearchParams(next).toString();
    router.replace(`${pathname}?${qs}`, { scroll: false });
  }

  return (
    <section aria-label="Selector de trimestre" className="flex flex-col gap-3">
      <label className="flex items-center gap-1.5 self-start text-[13px] text-muted">
        <span>Año</span>
        <select
          aria-label="Año"
          value={String(filters.year)}
          onChange={(e) => commit({ year: Number(e.currentTarget.value) })}
          className="min-h-[42px] rounded border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-action"
        >
          {years.map((year) => (
            <option key={year} value={String(year)}>
              {year}
            </option>
          ))}
        </select>
      </label>

      <div role="tablist" aria-label="Trimestre" className="flex flex-wrap gap-2">
        {QUARTERS.map((quarter) => {
          const selected = filters.quarter === quarter;
          const deadline = filingDeadline({ year: filters.year, quarter });
          const status = quarterStatusLabel({
            year: filters.year,
            quarter,
            deadline,
            today,
            todayRef,
          });

          return (
            <button
              key={quarter}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => commit({ quarter })}
              className={`flex min-h-[68px] flex-1 cursor-pointer flex-col gap-1 rounded border px-3.5 py-3 text-left transition-colors ${
                selected
                  ? "border-ink bg-ink text-surface"
                  : "border-border bg-surface text-ink hover:border-ink/40"
              }`}
            >
              <strong className="font-display text-lg font-semibold">
                T{quarter} · {filters.year}
              </strong>
              <span className={`text-xs ${selected ? "opacity-80" : "text-muted"}`}>
                {quarterMonthsLabel(quarter)} · {status}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function quarterStatusLabel({
  year,
  quarter,
  deadline,
  today,
  todayRef,
}: {
  year: number;
  quarter: Quarter;
  deadline: string;
  today: string;
  todayRef: { year: number; quarter: Quarter };
}): string {
  const shortDeadline = formatDate(deadline).slice(0, 5);

  if (deadline < today) {
    return `Presentado · ${shortDeadline}`;
  }

  const isCurrent = year === todayRef.year && quarter === todayRef.quarter;
  if (isCurrent) {
    return `En curso · plazo ${shortDeadline}`;
  }

  if (year > todayRef.year || (year === todayRef.year && quarter > todayRef.quarter)) {
    return `Próximo · plazo ${shortDeadline}`;
  }

  return `Pendiente · plazo ${shortDeadline}`;
}
