import { formatEUR } from "@trimestra/core";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { ExpenseFilters } from "@/components/expenses/expense-filters";
import { ExpenseSummaryTiles } from "@/components/expenses/expense-summary";
import { ExpenseTable } from "@/components/expenses/expense-table";
import {
  filterExpenses,
  formatPeriodLabel,
  getAvailableCategories,
  getAvailableYears,
  hasActiveFilters,
  parseExpenseFilters,
  summarizeExpenses,
} from "@/components/expenses/filters";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { getExpenses, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Gastos" };

interface ExpensesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Filters live in the URL, so the content renders per request inside Suspense. */
export default function ExpensesPage({ searchParams }: ExpensesPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Gastos" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando gastos" />
          </main>
        </>
      }
    >
      <ExpensesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ExpensesContent({ searchParams }: ExpensesPageProps) {
  const [expenses, resolvedParams] = await Promise.all([getExpenses(), searchParams]);
  const today = getToday();

  const filters = parseExpenseFilters(resolvedParams);
  const filtered = filterExpenses(expenses, filters);
  const summary = summarizeExpenses(filtered);
  const years = getAvailableYears(expenses, today);
  const categories = getAvailableCategories(expenses);
  const periodLabel = formatPeriodLabel(filters);
  const activeFilters = hasActiveFilters(filters);
  const demo = isDemo();

  const countLabel = `${filtered.length} ${filtered.length === 1 ? "gasto" : "gastos"}`;
  const subtitle = `${countLabel} · ${formatEUR(summary.total)}`;

  return (
    <>
      <PageHeader
        title="Gastos"
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/app/gastos/recurrentes" variant="secondary">
              Recurrentes
            </ButtonLink>
            <ButtonLink href="/app/gastos/nuevo">+ Nuevo gasto</ButtonLink>
          </div>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Suspense fallback={<div className="h-[50px]" aria-hidden="true" />}>
          <ExpenseFilters categories={categories} years={years} />
        </Suspense>
        <ExpenseSummaryTiles summary={summary} periodLabel={periodLabel} />
        <ExpenseTable
          expenses={filtered}
          totalCount={expenses.length}
          hasFilters={activeFilters}
          demo={demo}
        />
      </main>
    </>
  );
}
