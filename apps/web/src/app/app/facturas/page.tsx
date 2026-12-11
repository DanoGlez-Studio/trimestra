import { formatEUR } from "@trimestra/core";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import {
  countInvoicesByStatus,
  filterInvoices,
  formatPeriodLabel,
  getAvailableYears,
  hasActiveFilters,
  parseInvoiceFilters,
  summarizeInvoices,
} from "@/components/invoices/filters";
import { InvoiceFilters } from "@/components/invoices/invoice-filters";
import { InvoiceSummaryTiles } from "@/components/invoices/invoice-summary";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { getClients, getInvoices, getToday } from "@/lib/data";

export const metadata = { title: "Facturas" };

interface InvoicesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The filters live in the URL, so the content is rendered per request inside Suspense. */
export default function InvoicesPage({ searchParams }: InvoicesPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Facturas" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando facturas" />
          </main>
        </>
      }
    >
      <InvoicesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function InvoicesContent({ searchParams }: InvoicesPageProps) {
  const [invoices, clients, resolvedParams] = await Promise.all([
    getInvoices(),
    getClients(),
    searchParams,
  ]);
  const today = getToday();

  const filters = parseInvoiceFilters(resolvedParams);
  const filtered = filterInvoices(invoices, filters);
  const summary = summarizeInvoices(filtered);
  const statusCounts = countInvoicesByStatus(invoices, filters);
  const years = getAvailableYears(invoices, today);
  const periodLabel = formatPeriodLabel(filters);
  const activeFilters = hasActiveFilters(filters);

  const countLabel = `${filtered.length} ${filtered.length === 1 ? "factura" : "facturas"}`;
  const subtitle = `${countLabel} · ${formatEUR(summary.invoiced)} facturados`;

  return (
    <>
      <PageHeader
        title="Facturas"
        subtitle={subtitle}
        actions={
          <ButtonLink href="/app/facturas/recurrentes" variant="secondary">
            Recurrentes
          </ButtonLink>
        }
        createAction={<ButtonLink href="/app/facturas/nueva">Nueva factura</ButtonLink>}
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Suspense fallback={<div className="h-[92px]" aria-hidden="true" />}>
          <InvoiceFilters clients={clients} years={years} statusCounts={statusCounts} />
        </Suspense>
        <InvoiceSummaryTiles summary={summary} periodLabel={periodLabel} />
        <InvoiceTable invoices={filtered} totalCount={invoices.length} hasFilters={activeFilters} />
      </main>
    </>
  );
}
