import { formatDate } from "@trimestra/core";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Chip } from "@/components/ui/status-chip";
import { DOCUMENT_KIND_LABEL, type DocumentEntry } from "./archive";
import type { DocumentViewMode } from "./filters";

function FileIcon({ missing }: { missing: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className={missing ? "text-warning" : "text-action"}
      aria-hidden="true"
    >
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

export function DocumentBrowser({
  documents,
  totalCount,
  hasFilters,
  view,
}: {
  documents: readonly DocumentEntry[];
  totalCount: number;
  hasFilters: boolean;
  view: DocumentViewMode;
}) {
  if (documents.length === 0) {
    if (hasFilters) {
      return (
        <EmptyState
          title="No hay documentos con estos filtros"
          hint="Prueba a cambiar el trimestre, el cliente, el tipo o el texto de búsqueda."
          actions={
            <ButtonLink href="/app/documentos" variant="secondary">
              Limpiar filtros
            </ButtonLink>
          }
        />
      );
    }
    return (
      <EmptyState
        title="Aún no hay documentos"
        hint="Cuando emitas facturas, registres gastos o envíes presupuestos, sus PDF aparecerán aquí."
      />
    );
  }

  if (view === "grid") {
    return (
      <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
        {documents.map((doc, index) => {
          const content = (
            <>
              <FileIcon missing={doc.missing} />
              <span className="flex min-w-0 flex-col gap-1">
                <strong className={`truncate text-sm ${doc.missing ? "text-muted" : "text-ink"}`}>
                  {doc.name}
                </strong>
                <span className="flex flex-wrap items-center gap-1.5">
                  <Chip tone={doc.missing ? "warn" : "neutral"}>
                    {doc.missing ? "Falta" : DOCUMENT_KIND_LABEL[doc.kind]}
                  </Chip>
                  <span className="truncate text-xs text-muted">{doc.linkedLabel}</span>
                </span>
                <span className="text-xs text-muted">{formatDate(doc.date)}</span>
              </span>
            </>
          );

          const className = `rise row-hover flex items-start gap-3 rounded border border-border bg-surface p-3.5 ${
            doc.missing ? "opacity-90" : ""
          }`;
          const style = { animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` };

          if (doc.href) {
            return (
              <Link key={doc.id} href={doc.href} className={className} style={style}>
                {content}
              </Link>
            );
          }

          return (
            <div key={doc.id} className={className} style={style}>
              {content}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <Card>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.04em] text-muted">
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-2 py-3 font-semibold">Tipo</th>
              <th className="px-2 py-3 font-semibold">Vinculado a</th>
              <th className="px-4 py-3 font-semibold">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc, index) => {
              const rowClass = "rise row-hover border-t border-border";
              const style = { animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` };
              const typeChip = (
                <Chip tone={doc.missing ? "warn" : "neutral"}>
                  {doc.missing ? "Falta" : DOCUMENT_KIND_LABEL[doc.kind]}
                </Chip>
              );

              if (doc.href) {
                return (
                  <tr key={doc.id} className={rowClass} style={style}>
                    <td className="p-0">
                      <Link
                        href={doc.href}
                        className={`block px-4 py-2.5 font-medium ${
                          doc.missing ? "text-muted" : "text-ink"
                        }`}
                      >
                        {doc.name}
                      </Link>
                    </td>
                    <td className="p-0">
                      <Link href={doc.href} tabIndex={-1} className="block px-2 py-2.5">
                        {typeChip}
                      </Link>
                    </td>
                    <td className="p-0">
                      <Link href={doc.href} tabIndex={-1} className="block px-2 py-2.5 text-link">
                        {doc.linkedLabel}
                      </Link>
                    </td>
                    <td className="p-0">
                      <Link
                        href={doc.href}
                        tabIndex={-1}
                        className="block whitespace-nowrap px-4 py-2.5 text-muted"
                      >
                        {formatDate(doc.date)}
                      </Link>
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={doc.id} className={rowClass} style={style}>
                  <td className={`px-4 py-2.5 font-medium ${doc.missing ? "text-muted" : "text-ink"}`}>
                    {doc.name}
                  </td>
                  <td className="px-2 py-2.5">{typeChip}</td>
                  <td className="px-2 py-2.5 text-ink">{doc.linkedLabel}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(doc.date)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[13px] text-muted">
        <span>
          Mostrando {documents.length} {documents.length === 1 ? "documento" : "documentos"}
          {documents.length !== totalCount ? ` de ${totalCount}` : ""}
        </span>
      </div>
    </Card>
  );
}
