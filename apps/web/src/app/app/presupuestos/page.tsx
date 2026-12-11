import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import {
  countQuotesByStatus,
  filterQuotes,
  hasActiveFilters,
  parseQuoteFilters,
  summarizeQuotes,
  toQuoteViews,
} from "@/components/quotes/filters";
import { QuoteFilters } from "@/components/quotes/quote-filters";
import { QuoteSummaryTiles } from "@/components/quotes/quote-summary";
import { QuoteTable } from "@/components/quotes/quote-table";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { getClients, getProfile, getQuotes, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Presupuestos" };

interface QuotesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The filters live in the URL, so the content is rendered per request inside Suspense. */
export default function QuotesPage({ searchParams }: QuotesPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Presupuestos" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando presupuestos" />
          </main>
        </>
      }
    >
      <QuotesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function QuotesContent({ searchParams }: QuotesPageProps) {
  const [quotes, clients, profile, resolvedParams] = await Promise.all([
    getQuotes(),
    getClients(),
    getProfile(),
    searchParams,
  ]);
  const demo = isDemo();
  const today = getToday();

  const views = toQuoteViews(quotes, clients, profile);
  const filters = parseQuoteFilters(resolvedParams);
  const filtered = filterQuotes(views, filters);
  const summary = summarizeQuotes(filtered);
  const statusCounts = countQuotesByStatus(views, filters);
  const activeFilters = hasActiveFilters(filters);

  const countLabel = `${filtered.length} ${filtered.length === 1 ? "presupuesto" : "presupuestos"}`;
  const subtitle = `${countLabel} · se convierten en factura con un clic`;

  return (
    <>
      <PageHeader
        title="Presupuestos"
        subtitle={subtitle}
        createAction={<ButtonLink href="/app/presupuestos/nuevo">Nuevo presupuesto</ButtonLink>}
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Suspense fallback={<div className="h-[92px]" aria-hidden="true" />}>
          <QuoteFilters clients={clients} statusCounts={statusCounts} />
        </Suspense>
        <QuoteSummaryTiles summary={summary} />
        <QuoteTable
          quotes={filtered}
          totalCount={views.length}
          hasFilters={activeFilters}
          demo={demo}
          today={today}
        />
      </main>
    </>
  );
}
