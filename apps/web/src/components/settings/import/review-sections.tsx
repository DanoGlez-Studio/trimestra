"use client";

import { formatDate, formatEUR, mergeExpenseCategories } from "@trimestra/core";
import type { ComponentProps } from "react";
import type { DraftClient, DraftDocument, DraftExpense } from "@/lib/import/drafts";
import type { DocumentReview, Review } from "@/lib/import/review";
import { TextInput } from "../field";
import { ReviewTable, type RowActions } from "./review-table";

const CATEGORIES_ID = "import-categories";
export const CLIENTS_ID = "import-clients";

const cell = "px-2 py-2 text-ink";
const amount = "whitespace-nowrap px-2 py-2 text-right text-ink";

function CellInput(props: ComponentProps<typeof TextInput>) {
  return (
    <td className="px-2 py-2">
      <TextInput {...props} className={`w-full py-1.5 ${props.className ?? ""}`} />
    </td>
  );
}

export function DocumentReviewSection({
  kind,
  drafts,
  reviews,
  markAsPaid,
  onEdit,
  ...actions
}: RowActions & {
  kind: "invoices" | "quotes";
  drafts: readonly DraftDocument[];
  reviews: readonly DocumentReview[];
  markAsPaid: boolean;
  onEdit: (key: string, change: Partial<DraftDocument>) => void;
}) {
  const invoices = kind === "invoices";

  function collected(draft: DraftDocument): string {
    if (draft.voided) return "Anulada";
    const date = draft.payment?.date ?? (markAsPaid ? draft.date : "");
    if (!date) return draft.payment ? "Cobrada" : "Sin cobrar";
    return `Cobrada el ${formatDate(date < draft.date ? draft.date : date)}`;
  }

  return (
    <ReviewTable
      {...actions}
      title={invoices ? "Facturas" : "Presupuestos"}
      columns={[
        { label: "Número" },
        { label: "Fecha" },
        { label: "Cliente" },
        { label: "Conceptos" },
        { label: "Total", right: true },
        ...(invoices ? [{ label: "Cobro" }] : []),
      ]}
      drafts={drafts}
      reviews={reviews}
      cells={(draft, index, messagesId) => (
        <>
          <CellInput
            aria-label={`Número de ${draft.source}`}
            aria-describedby={messagesId}
            value={draft.number}
            maxLength={32}
            onChange={(event) => onEdit(draft.key, { number: event.target.value })}
            className="min-w-[110px]"
          />
          <CellInput
            type="date"
            aria-label={`Fecha de ${draft.source}`}
            aria-describedby={messagesId}
            value={draft.date}
            onChange={(event) => onEdit(draft.key, { date: event.target.value })}
          />
          <CellInput
            aria-label={`Cliente de ${draft.source}`}
            aria-describedby={messagesId}
            list={CLIENTS_ID}
            value={draft.client.name}
            invalid={!draft.client.name.trim()}
            maxLength={200}
            onChange={(event) => onEdit(draft.key, { client: { ...draft.client, name: event.target.value } })}
            className="min-w-[170px]"
          />
          <td className={cell}>
            {draft.lines[0]?.description ?? "—"}
            {draft.lines.length > 1 ? <span className="text-muted"> +{draft.lines.length - 1} más</span> : null}
          </td>
          <td className={`${amount} font-semibold`}>{formatEUR(reviews[index].total)}</td>
          {invoices ? <td className="px-2 py-2 text-muted">{collected(draft)}</td> : null}
        </>
      )}
    />
  );
}

export function ExpenseReviewSection({
  drafts,
  reviews,
  onEdit,
  ...actions
}: RowActions & {
  drafts: readonly DraftExpense[];
  reviews: readonly Review[];
  onEdit: (key: string, change: Partial<DraftExpense>) => void;
}) {
  return (
    <>
      <datalist id={CATEGORIES_ID}>
        {mergeExpenseCategories([]).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <ReviewTable
        {...actions}
        title="Gastos"
        columns={[
          { label: "Fecha" },
          { label: "Proveedor" },
          { label: "Categoría" },
          { label: "Importe", right: true },
          { label: "Impuesto", right: true },
        ]}
        drafts={drafts}
        reviews={reviews}
        cells={(draft, _index, messagesId) => (
          <>
            <CellInput
              type="date"
              aria-label={`Fecha de ${draft.source}`}
              aria-describedby={messagesId}
              value={draft.date}
              onChange={(event) => onEdit(draft.key, { date: event.target.value })}
            />
            <CellInput
              aria-label={`Proveedor de ${draft.source}`}
              aria-describedby={messagesId}
              value={draft.supplier}
              maxLength={200}
              onChange={(event) => onEdit(draft.key, { supplier: event.target.value })}
              className="min-w-[160px]"
            />
            <CellInput
              aria-label={`Categoría de ${draft.source}`}
              aria-describedby={messagesId}
              list={CATEGORIES_ID}
              value={draft.category}
              maxLength={100}
              onChange={(event) => onEdit(draft.key, { category: event.target.value })}
              className="min-w-[170px]"
            />
            <td className={`${amount} font-semibold`}>{formatEUR(draft.base)}</td>
            <td className={amount}>{draft.tax > 0 ? formatEUR(draft.tax) : "—"}</td>
          </>
        )}
      />
    </>
  );
}

export function ClientReviewSection({
  drafts,
  reviews,
  ...actions
}: RowActions & { drafts: readonly DraftClient[]; reviews: readonly Review[] }) {
  return (
    <ReviewTable
      {...actions}
      title="Clientes"
      columns={[{ label: "Nombre" }, { label: "NIF" }, { label: "Email" }, { label: "Dirección" }]}
      drafts={drafts}
      reviews={reviews}
      cells={(draft) => (
        <>
          <td className={`${cell} font-medium`}>{draft.name || "—"}</td>
          <td className={cell}>{draft.nif || "—"}</td>
          <td className={cell}>{draft.email || "—"}</td>
          <td className={cell}>{draft.address || "—"}</td>
        </>
      )}
    />
  );
}
