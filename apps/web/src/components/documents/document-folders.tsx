import Link from "next/link";
import type { DocumentFolderSummary } from "./archive";
import { type DocumentFiltersState, toSearchParams } from "./filters";

function FolderIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="text-action"
      aria-hidden="true"
    >
      <path d="M3 6h6l2 2h10v11H3z" />
    </svg>
  );
}

export function DocumentFolders({
  folders,
  filters,
}: {
  folders: readonly DocumentFolderSummary[];
  filters: DocumentFiltersState;
}) {
  return (
    <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
      {folders.map((folder) => {
        const selected = filters.type === folder.kind;
        const next: DocumentFiltersState = {
          ...filters,
          type: selected ? null : folder.kind,
        };
        const qs = toSearchParams(next).toString();
        const href = qs ? `/app/documentos?${qs}` : "/app/documentos";
        const countLabel = `${folder.count} ${folder.count === 1 ? "archivo" : "archivos"}`;

        return (
          <Link
            key={folder.kind}
            href={href}
            aria-current={selected ? "true" : undefined}
            className={`rise flex items-center gap-2.5 rounded border p-3.5 transition-colors ${
              selected
                ? "border-action bg-[var(--chip-info-bg)]"
                : "border-border bg-surface hover:border-border-strong"
            }`}
          >
            <FolderIcon />
            <span className="flex flex-col">
              <strong className="text-sm text-ink">{folder.label}</strong>
              <span className="text-xs text-muted">{countLabel}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
