import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PageHeader } from "@/components/app/page-header";
import { buildClientsHref, clientKindLabel, filterClients, summarizeClients } from "@/components/clients/filters";
import { EMPTY_EXPENSE_FILTERS, filterExpenses } from "@/components/expenses/filters";
import { EMPTY_INVOICE_FILTERS, filterInvoices } from "@/components/invoices/filters";
import { EMPTY_QUOTE_FILTERS, filterQuotes, toQuoteViews } from "@/components/quotes/filters";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { InvoiceStatusChip, QuoteStatusChip } from "@/components/ui/status-chip";
import { getClients, getExpenses, getInvoices, getProfile, getQuotes } from "@/lib/data";

export const metadata = { title: "Buscar" };

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Rows shown per section; the rest are one click away in its own list. */
const LIMIT = 6;

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Buscar" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Buscando" />
          </main>
        </>
      }
    >
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

interface Result {
  id: string;
  href: string;
  title: string;
  detail: string;
  amount?: string;
  chip?: ReactNode;
}

async function SearchContent({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = ((Array.isArray(q) ? q[0] : q) ?? "").trim();

  if (!query) {
    return (
      <>
        <PageHeader title="Buscar" searchQuery="" />
        <main className="px-7 py-6 max-sm:px-4">
          <EmptyState
            title="¿Qué buscas?"
            hint="Escribe un número de factura o presupuesto, un cliente, un NIF o un proveedor."
          />
        </main>
      </>
    );
  }

  const [invoices, quotes, clients, expenses, profile] = await Promise.all([
    getInvoices(),
    getQuotes(),
    getClients(),
    getExpenses(),
    getProfile(),
  ]);

  const listHref = (path: string) => `${path}?q=${encodeURIComponent(query)}`;
  const sections: { title: string; href: string; results: Result[] }[] = [
    {
      title: "Facturas",
      href: listHref("/app/facturas"),
      results: filterInvoices(invoices, { ...EMPTY_INVOICE_FILTERS, query }).map((invoice) => ({
        id: invoice.id,
        href: `/app/facturas/${invoice.id}`,
        title: `${invoice.number} · ${invoice.client.name}`,
        detail: formatDate(invoice.date),
        amount: formatEUR(invoice.totals.total),
        chip: <InvoiceStatusChip status={invoice.displayStatus} />,
      })),
    },
    {
      title: "Presupuestos",
      href: listHref("/app/presupuestos"),
      results: filterQuotes(toQuoteViews(quotes, clients, profile), { ...EMPTY_QUOTE_FILTERS, query }).map((quote) => ({
        id: quote.id,
        href: `/app/presupuestos?q=${encodeURIComponent(quote.number)}`,
        title: `${quote.number} · ${quote.client.name}`,
        detail: formatDate(quote.date),
        amount: formatEUR(quote.totals.total),
        chip: <QuoteStatusChip status={quote.status} />,
      })),
    },
    {
      title: "Clientes",
      href: listHref("/app/clientes"),
      results: filterClients(summarizeClients(clients, invoices), { query, kind: null }).map(
        ({ client }) => ({
          id: client.id,
          href: buildClientsHref({ query: "", kind: null, selectedId: client.id }),
          title: client.name,
          detail: `${clientKindLabel(client.kind)} · ${client.nif}`,
        }),
      ),
    },
    {
      title: "Gastos",
      href: listHref("/app/gastos"),
      results: filterExpenses(expenses, { ...EMPTY_EXPENSE_FILTERS, query }).map((expense) => ({
        id: expense.id,
        href: `/app/gastos/${expense.id}`,
        title: expense.supplier,
        detail: `${formatDate(expense.date)} · ${expense.category}`,
        amount: formatEUR(expense.base + expense.tax),
      })),
    },
  ].filter((section) => section.results.length > 0);

  const total = sections.reduce((sum, section) => sum + section.results.length, 0);

  return (
    <>
      <PageHeader
        title="Buscar"
        subtitle={`${total} ${total === 1 ? "resultado" : "resultados"} para «${query}»`}
        searchQuery={query}
      />
      <main className="flex flex-col gap-4 px-7 py-6 max-sm:px-4">
        <p role="status" className="text-[13px] text-muted md:hidden">
          {total} {total === 1 ? "resultado" : "resultados"}
        </p>
        {total === 0 && (
          <EmptyState
            title={`No hay resultados para «${query}»`}
            hint="Prueba con otro nombre, número de documento o NIF."
          />
        )}
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader
              title={`${section.title} (${section.results.length})`}
              action={
                section.results.length > LIMIT ? (
                  <Link href={section.href} className="text-sm font-medium text-link">
                    Ver todos
                  </Link>
                ) : undefined
              }
            />
            <ul>
              {section.results.slice(0, LIMIT).map((result) => (
                <li key={result.id} className="border-t border-border">
                  <Link href={result.href} className="row-hover flex min-h-16 items-center gap-3 px-[18px] py-2.5">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <strong className="truncate text-sm font-semibold text-ink">{result.title}</strong>
                      <span className="truncate text-[13px] text-muted">{result.detail}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 text-sm font-semibold text-ink">
                      {result.amount}
                      {result.chip}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </main>
    </>
  );
}
