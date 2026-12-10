import { formatEUR } from "@trimestra/core";
import { Suspense } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PageHeader } from "@/components/app/page-header";
import { ClientFilters } from "@/components/clients/client-filters";
import { ClientList } from "@/components/clients/client-list";
import { ClientPanel } from "@/components/clients/client-panel";
import {
  countClientsByKind,
  filterClients,
  getClientQuotes,
  hasActiveClientFilters,
  parseClientFilters,
  resolveSelectedClient,
  summarizeClients,
} from "@/components/clients/filters";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { getClients, getInvoices, getProfile, getQuotes } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Clientes" };

interface ClientsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Filters and selection live in the URL, so content renders per request inside Suspense. */
export default function ClientsPage({ searchParams }: ClientsPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Clientes" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando clientes" />
          </main>
        </>
      }
    >
      <ClientsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ClientsContent({ searchParams }: ClientsPageProps) {
  const [clients, invoices, quotes, profile, resolvedParams] = await Promise.all([
    getClients(),
    getInvoices(),
    getQuotes(),
    getProfile(),
    searchParams,
  ]);
  const demo = isDemo();

  const filters = parseClientFilters(resolvedParams);
  const withMetrics = summarizeClients(clients, invoices);
  const filtered = filterClients(withMetrics, filters);
  const kindCounts = countClientsByKind(withMetrics, filters.query);
  const selected = resolveSelectedClient(filtered, filters.selectedId);
  const activeFilters = hasActiveClientFilters(filters);

  const clientQuotes = selected
    ? getClientQuotes(quotes, selected.client.id, profile.region)
    : [];

  const countLabel = `${filtered.length} ${filtered.length === 1 ? "cliente" : "clientes"}`;
  const invoicedTotal = filtered.reduce((sum, item) => sum + item.metrics.invoicedBase, 0);
  const subtitle = `${countLabel} · ${formatEUR(invoicedTotal)} facturados`;

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle={subtitle}
        actions={
          <DemoGuardButton
            demo={demo}
            title="El cliente no se guardará"
            message="En la demo no se guardan cambios. Crea tu cuenta para dar de alta clientes y trabajar con tus datos."
          >
            + Nuevo cliente
          </DemoGuardButton>
        }
      />
      <main className="flex min-h-0 flex-1 flex-col px-0 py-0">
        <div className="flex min-h-[calc(100vh-8rem)] flex-wrap">
          <section
            aria-label="Listado de clientes"
            className="flex w-full max-w-full flex-[0_1_380px] flex-col border-r border-border bg-surface"
          >
            <Suspense fallback={<div className="h-[148px] border-b border-border" aria-hidden="true" />}>
              <ClientFilters clients={clients} kindCounts={kindCounts} />
            </Suspense>
            {filtered.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title={
                    activeFilters ? "No hay clientes con estos filtros" : "Aún no tienes clientes"
                  }
                  hint={
                    activeFilters
                      ? "Prueba a cambiar el tipo o el texto de búsqueda."
                      : "Crea tu primer cliente para empezar a emitir facturas."
                  }
                  actions={
                    activeFilters ? (
                      <ButtonLink href="/app/clientes" variant="secondary">
                        Limpiar filtros
                      </ButtonLink>
                    ) : (
                      <DemoGuardButton
                        demo={demo}
                        title="El cliente no se guardará"
                        message="En la demo no se guardan cambios. Crea tu cuenta para dar de alta clientes y trabajar con tus datos."
                      >
                        + Nuevo cliente
                      </DemoGuardButton>
                    )
                  }
                />
              </div>
            ) : (
              <ClientList
                clients={filtered}
                selectedId={selected?.client.id ?? null}
                filters={filters}
                totalCount={withMetrics.length}
              />
            )}
          </section>

          <div className="min-w-0 flex-[1_1_560px] px-7 py-6 max-sm:px-4">
            {selected ? <ClientPanel client={selected} quotes={clientQuotes} demo={demo} /> : null}
          </div>
        </div>
      </main>
    </>
  );
}
