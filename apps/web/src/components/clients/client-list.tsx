import { formatEUR } from "@trimestra/core";
import Link from "next/link";
import {
  buildClientsHref,
  type ClientFiltersState,
  clientKindLabel,
  type ClientWithMetrics,
} from "./filters";

/** White initials sit on these in both themes, so they do not use the theme colours. */
const AVATAR_TONES = [
  "bg-action",
  "bg-[#0b6b5f]",
  "bg-[#334155]",
  "bg-[#6d28d9]",
  "bg-[#9a3412]",
] as const;

export function ClientList({
  clients,
  selectedId,
  filters,
  totalCount,
}: {
  clients: readonly ClientWithMetrics[];
  selectedId: string | null;
  filters: Pick<ClientFiltersState, "query" | "kind">;
  totalCount: number;
}) {
  if (clients.length === 0) {
    return null;
  }

  return (
    <>
      <ul className="divide-y divide-border">
        {clients.map((item, index) => {
          const isSelected = item.client.id === selectedId;
          const hasPending = item.metrics.pending > 0;
          const hasOverdue = item.metrics.overdueCount > 0;
          const avatarClass = AVATAR_TONES[index % AVATAR_TONES.length];
          const href = buildClientsHref({
            query: filters.query,
            kind: filters.kind,
            selectedId: item.client.id,
          });

          return (
            <li key={item.client.id}>
              <Link
                href={href}
                scroll={false}
                aria-current={isSelected ? "true" : undefined}
                className={`flex items-center gap-3 border-l-[3px] px-4 py-3.5 text-left transition-colors ${
                  isSelected
                    ? "border-l-action bg-[var(--row-hover)]"
                    : "row-hover border-l-transparent bg-surface"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-sm text-xs font-semibold text-white ${avatarClass}`}
                >
                  {item.initials}
                </span>

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <strong className="truncate text-sm font-semibold text-ink">{item.client.name}</strong>
                  <span className="truncate text-xs text-muted">
                    {clientKindLabel(item.client.kind)} ·{" "}
                    <span className="font-mono">{item.client.nif}</span>
                  </span>
                </span>

                <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                  <span className="text-[13px] font-semibold text-ink">
                    {formatEUR(item.metrics.invoicedBase)}
                  </span>
                  <span
                    className={`text-xs ${
                      hasOverdue
                        ? "font-medium text-danger"
                        : hasPending
                          ? "font-medium text-ink"
                          : "text-subtle"
                    }`}
                  >
                    Pend. {formatEUR(item.metrics.pending)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-border px-4 py-2.5 text-xs text-muted">
        Mostrando {clients.length} {clients.length === 1 ? "cliente" : "clientes"}
        {clients.length !== totalCount ? ` de ${totalCount}` : ""}
      </div>
    </>
  );
}
