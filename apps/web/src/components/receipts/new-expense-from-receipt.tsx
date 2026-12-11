"use client";

import { deductibleByDefaultFor, formatEUR } from "@trimestra/core";
import { useState } from "react";
import { ExpenseForm, type ExpenseFormInitial } from "@/components/expenses/expense-form";
import { Card } from "@/components/ui/card";
import type { ReceiptFields } from "@/lib/receipts/files";
import { ReceiptUploadZone } from "./receipt-upload";

/** New expense: upload the receipt, check what was read and save; or type it in. */
export function NewExpenseFromReceipt({
  categories,
  today,
  available,
}: {
  categories: readonly string[];
  today: string;
  /** The plan includes receipts (Pro). */
  available: boolean;
}) {
  const fallback = categories[0] ?? "Otros";
  const empty: ExpenseFormInitial = {
    supplier: "",
    date: today,
    base: "",
    tax: "",
    category: fallback,
    deductible: deductibleByDefaultFor(fallback),
    recurring: "",
  };
  const [upload, setUpload] = useState<{ receiptId: string; fields: ReceiptFields | null; notice?: string; preview: string | null } | null>(null);

  const initial: ExpenseFormInitial = upload?.fields
    ? {
        supplier: upload.fields.supplier ?? "",
        date: upload.fields.date ?? today,
        base: upload.fields.base === null ? "" : formatEUR(upload.fields.base, { symbol: false }),
        tax: upload.fields.tax === null ? "" : formatEUR(upload.fields.tax, { symbol: false }),
        category: upload.fields.category && categories.includes(upload.fields.category) ? upload.fields.category : fallback,
        deductible: deductibleByDefaultFor(upload.fields.category ?? fallback),
        recurring: "",
      }
    : empty;

  return (
    <div className="flex flex-wrap items-start gap-6">
      {available ? (
        <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 p-[22px]">
          <h2 className="m-0 text-base font-semibold">Justificante</h2>
          {upload ? (
            <>
              {upload.preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file
                <img src={upload.preview} alt="Ticket subido" className="max-h-[420px] w-full rounded border border-border object-contain" />
              ) : (
                <p className="m-0 text-sm text-ink">PDF subido.</p>
              )}
              <p role="status" className="m-0 text-sm text-muted">
                {upload.notice ?? "Hemos rellenado los datos del ticket. Revísalos antes de guardar."}
              </p>
              <button
                type="button"
                onClick={() => setUpload(null)}
                className="cursor-pointer self-start border-0 bg-transparent p-0 text-sm font-semibold text-link"
              >
                Subir otro
              </button>
            </>
          ) : (
            <>
              <ReceiptUploadZone onUploaded={(result, preview) => setUpload({ receiptId: result.receiptId, fields: result.fields ?? null, notice: result.notice, preview })} />
              <p className="m-0 text-[13px] text-muted">Leemos el proveedor, la fecha y los importes, y guardamos el justificante con el gasto.</p>
            </>
          )}
        </Card>
      ) : null}
      <div className="min-w-0 flex-[1_1_420px]">
        <ExpenseForm
          key={upload?.receiptId ?? "manual"}
          categories={categories}
          initial={initial}
          demo={false}
          suggested={Boolean(upload?.fields)}
          receiptId={upload?.receiptId}
          cancelHref="/app/gastos"
        />
        {!available ? (
          <p className="mt-3 text-sm text-muted">Con el plan Pro subes la foto del ticket, se rellena solo y se guarda con el gasto.</p>
        ) : null}
      </div>
    </div>
  );
}
