"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";
import type { Review } from "@/lib/import/review";

export interface RowActions {
  isSelected: (review: Review) => boolean;
  onSelect: (keys: string[], selected: boolean) => void;
  onRemove: (key: string) => void;
}

interface Column {
  label: string;
  right?: boolean;
}

/** Shared by every kind of record: selection, messages under each row and removing it. */
export function ReviewTable<T extends { key: string; source: string }>({
  title,
  columns,
  drafts,
  reviews,
  cells,
  isSelected,
  onSelect,
  onRemove,
}: RowActions & {
  title: string;
  columns: Column[];
  drafts: readonly T[];
  reviews: readonly Review[];
  /** The cells of a row; `messagesId` describes its inputs when it has messages. */
  cells: (draft: T, index: number, messagesId: string | undefined) => ReactNode;
}) {
  const usable = reviews.filter((review) => review.errors.length === 0);
  const selected = usable.filter(isSelected).length;
  const all = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (all.current) all.current.indeterminate = selected > 0 && selected < usable.length;
  }, [selected, usable.length]);

  if (drafts.length === 0) return null;
  return (
    <section className="flex min-w-0 flex-col gap-2.5">
      <h3 className="m-0 text-base font-semibold text-ink">
        {title} ({drafts.length})
      </h3>
      <div className="relative max-h-[560px] overflow-auto rounded border border-border">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-surface-muted text-[13px] text-muted">
            <tr>
              <th scope="col" className="w-10 py-2.5 pl-3 pr-1">
                <input
                  ref={all}
                  type="checkbox"
                  aria-label={`Seleccionar todo: ${title}`}
                  disabled={usable.length === 0}
                  checked={usable.length > 0 && selected === usable.length}
                  onChange={(event) =>
                    onSelect(
                      usable.map((review) => review.key),
                      event.target.checked,
                    )
                  }
                />
              </th>
              {columns.map((column) => (
                <th key={column.label} scope="col" className={`px-2 py-2.5 font-semibold ${column.right ? "text-right" : ""}`}>
                  {column.label}
                </th>
              ))}
              <th scope="col" className="py-2.5 pl-2 pr-3">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {drafts.map((draft, index) => {
              const review = reviews[index];
              const messages = review.errors.length + review.warnings.length > 0;
              const messagesId = messages ? `import-${title}-${index}` : undefined;
              return (
                <Fragment key={draft.key}>
                  <tr className="border-t border-border">
                    <td className="py-2 pl-3 pr-1">
                      <input
                        type="checkbox"
                        aria-label={`Importar ${draft.source}`}
                        aria-describedby={messagesId}
                        disabled={review.errors.length > 0}
                        checked={isSelected(review)}
                        onChange={(event) => onSelect([draft.key], event.target.checked)}
                      />
                    </td>
                    {cells(draft, index, messagesId)}
                    <td className="py-2 pl-2 pr-3 text-right">
                      <button
                        type="button"
                        aria-label={`Quitar ${draft.source}`}
                        onClick={() => onRemove(draft.key)}
                        className="cursor-pointer border-0 bg-transparent p-1.5 text-[13px] font-medium text-link"
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                  {messages ? (
                    <tr>
                      <td />
                      <td id={messagesId} colSpan={columns.length + 1} className="px-2 pb-2.5 text-[13px] leading-relaxed">
                        {review.errors.map((message) => (
                          <span key={message} className="block text-danger">
                            Corrige: {message}
                          </span>
                        ))}
                        {review.warnings.map((message) => (
                          <span key={message} className="block text-muted">
                            Revisa: {message}
                          </span>
                        ))}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
