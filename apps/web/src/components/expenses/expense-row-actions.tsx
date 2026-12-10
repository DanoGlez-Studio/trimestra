"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { deleteExpense } from "@/lib/actions/records";
import type { Expense } from "@/lib/data";

const DEMO_TITLE = "Este gasto no se eliminará";
const DEMO_MESSAGE =
  "En la demo los cambios no se persisten. Crea tu cuenta para gestionar gastos de verdad.";

/** Edit link and delete (with confirm) for one expense row. */
export function ExpenseRowActions({ expense, demo }: { expense: Expense; demo: boolean }) {
  const router = useRouter();
  const titleId = useId();
  const deleteRef = useRef<HTMLDialogElement>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = deleteRef.current;
    if (!dialog) return;
    if (deleteOpen && !dialog.open) dialog.showModal();
    if (!deleteOpen && dialog.open) dialog.close();
  }, [deleteOpen]);

  async function confirmDelete() {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await deleteExpense(expense.id);
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }
    setDeleteOpen(false);
    setPending(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <ButtonLink
          href={`/app/gastos/${expense.id}`}
          variant="ghost"
          className="min-h-9 px-2 py-1.5 text-[13px]"
        >
          Editar
        </ButtonLink>
        <DemoGuardButton
          demo={demo}
          variant="ghost"
          className="min-h-9 px-2 py-1.5 text-[13px] text-danger"
          title={DEMO_TITLE}
          message={DEMO_MESSAGE}
          onAction={() => {
            setError(null);
            setDeleteOpen(true);
          }}
        >
          Eliminar
        </DemoGuardButton>
      </div>

      <dialog
        ref={deleteRef}
        onClose={() => setDeleteOpen(false)}
        aria-labelledby={titleId}
        className="m-auto w-[440px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
      >
        <div className="flex flex-col gap-3">
          <strong id={titleId} className="font-display text-[22px]">
            ¿Eliminar este gasto?
          </strong>
          <p className="m-0 text-sm leading-relaxed text-muted">
            Se borrará el gasto de {expense.supplier}. Esta acción no se puede deshacer.
          </p>
          {error ? (
            <p role="alert" className="m-0 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={() => setDeleteOpen(false)}
              disabled={pending}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={buttonClass("danger")}
              onClick={confirmDelete}
              disabled={pending}
            >
              {pending ? "Eliminando…" : "Eliminar"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
