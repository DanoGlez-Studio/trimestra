"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { attachReceiptToExpense } from "@/lib/actions/records";
import { ReceiptUploadZone } from "./receipt-upload";

/** The receipt of an existing expense: see it, or add or replace it. */
export function ExpenseReceiptPanel({ expenseId, hasReceipt, available }: { expenseId: string; hasReceipt: boolean; available: boolean }) {
  const router = useRouter();
  const [replacing, setReplacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function attach(receiptId: string) {
    setError(null);
    const result = await attachReceiptToExpense(expenseId, receiptId);
    if (!result.ok) setError(result.error);
    else {
      setReplacing(false);
      router.refresh();
    }
  }

  return (
    <Card className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 p-[22px]">
      <h2 className="m-0 text-base font-semibold">Justificante</h2>
      {hasReceipt && !replacing ? (
        <div className="flex flex-wrap gap-3">
          <a href={`/app/gastos/${expenseId}/justificante`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-link">
            Ver el justificante
          </a>
          {available ? (
            <button type="button" onClick={() => setReplacing(true)} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-link">
              Cambiarlo
            </button>
          ) : null}
        </div>
      ) : available ? (
        <ReceiptUploadZone label="Arrastra aquí la foto o el PDF" onUploaded={(result) => void attach(result.receiptId)} />
      ) : (
        <p className="m-0 text-sm text-muted">Guardar el justificante con el gasto está en el plan Pro.</p>
      )}
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
