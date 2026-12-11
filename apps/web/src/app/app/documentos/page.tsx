import { quarterOf } from "@trimestra/core";
import { Suspense } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PageHeader } from "@/components/app/page-header";
import {
  buildDocumentArchive,
  getDocumentClients,
  getDocumentYears,
  summarizeDocumentFolders,
} from "@/components/documents/archive";
import { DocumentBrowser } from "@/components/documents/document-browser";
import { DocumentFolders } from "@/components/documents/document-folders";
import { DocumentToolbar } from "@/components/documents/document-toolbar";
import { DocumentTree } from "@/components/documents/document-tree";
import {
  filterDocuments,
  formatDocumentBreadcrumb,
  hasActiveFilters,
  parseDocumentFilters,
} from "@/components/documents/filters";
import { DocumentUploadZone } from "@/components/documents/upload-zone";
import { ListSkeleton } from "@/components/ui/states";
import { getClients, getExpenses, getInvoices, getQuotes, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Documentos" };

interface DocumentsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Filters live in the URL, so the content is rendered per request inside Suspense. */
export default function DocumentsPage({ searchParams }: DocumentsPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Documentos" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando documentos" />
          </main>
        </>
      }
    >
      <DocumentsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DocumentsContent({ searchParams }: DocumentsPageProps) {
  const [invoices, expenses, quotes, clients, resolvedParams] = await Promise.all([
    getInvoices(),
    getExpenses(),
    getQuotes(),
    getClients(),
    searchParams,
  ]);
  const today = getToday();
  const demo = isDemo();

  const archive = buildDocumentArchive(invoices, expenses, quotes, clients);
  const filters = parseDocumentFilters(resolvedParams);
  const filteredWithoutType = filterDocuments(archive, { ...filters, type: null });
  const filtered = filterDocuments(archive, filters);
  const folders = summarizeDocumentFolders(filteredWithoutType);
  const years = getDocumentYears(archive, today);
  const treeClients = getDocumentClients(archive, clients);
  const activeFilters = hasActiveFilters(filters);
  const breadcrumb = formatDocumentBreadcrumb(filters);
  const currentYear = quarterOf(today).year;

  const countLabel = `${filtered.length} ${filtered.length === 1 ? "documento" : "documentos"}`;

  return (
    <>
      <PageHeader
        title="Documentos"
        subtitle={`${countLabel} en el archivo`}
        actions={
          <DemoGuardButton
            demo={demo}
            variant="primary"
            title="Los archivos no se subirán"
            message="En la demo no se guardan documentos. Crea tu cuenta para subir PDFs y tickets a tu archivo."
          >
            Subir archivos
          </DemoGuardButton>
        }
      />
      <main className="flex flex-col gap-4 px-7 py-6 max-sm:px-4">
        <Suspense fallback={<div className="h-[42px]" aria-hidden="true" />}>
          <DocumentToolbar />
        </Suspense>

        <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          {breadcrumb.map((crumb, index) => {
            const isLast = index === breadcrumb.length - 1;
            return (
              <span key={`${crumb}-${index}`} className="flex items-center gap-1.5">
                {index > 0 && <span aria-hidden="true">›</span>}
                {isLast ? <strong className="text-ink">{crumb}</strong> : <span>{crumb}</span>}
              </span>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-start gap-5">
          <Suspense fallback={<div className="h-64 w-60 rounded border border-border bg-surface" aria-hidden="true" />}>
            <DocumentTree years={years} clients={treeClients} currentYear={currentYear} />
          </Suspense>

          <div className="flex min-w-0 flex-[1_1_600px] flex-col gap-3.5">
            <DocumentFolders folders={folders} filters={filters} />
            {demo && <DocumentUploadZone demo={demo} />}
            <DocumentBrowser
              documents={filtered}
              totalCount={archive.length}
              hasFilters={activeFilters}
              view={filters.view}
            />
          </div>
        </div>
      </main>
    </>
  );
}
