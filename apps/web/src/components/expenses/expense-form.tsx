"use client";

import { deductibleByDefaultFor } from "@trimestra/core";

import { formatEUR, parseEUR } from "@trimestra/core";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createExpense, updateExpense } from "@/lib/actions/records";
import type { ExpenseInput } from "@/lib/actions/schemas";

/** Preset for the deductible checkbox when the user picks a category. */

const FIELD =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const FIELD_SUGGESTED =
  "rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40 px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const FIELD_ERROR = "border-danger focus:border-danger";

export type ExpenseRecurringChoice = "" | "monthly" | "yearly";

export interface ExpenseFormInitial {
  date: string;
  supplier: string;
  category: string;
  /** EUR text, Spanish style (e.g. `12,50`). */
  base: string;
  tax: string;
  deductible: boolean;
  recurring: ExpenseRecurringChoice;
}

export function expenseToFormInitial(expense: {
  date: string;
  supplier: string;
  category: string;
  base: number;
  tax: number;
  deductible: boolean;
  recurring?: "monthly" | "yearly" | null;
}): ExpenseFormInitial {
  return {
    date: expense.date,
    supplier: expense.supplier,
    category: expense.category,
    base: formatEUR(expense.base, { symbol: false }),
    tax: formatEUR(expense.tax, { symbol: false }),
    deductible: expense.deductible,
    recurring: expense.recurring ?? "",
  };
}

function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} role="alert" className="text-sm font-normal text-danger">
      {children}
    </span>
  );
}

function SuggestedBadge() {
  return (
    <span className="rounded bg-[var(--chip-ok-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--chip-ok-fg)]">
      propuesto
    </span>
  );
}

function buildExpenseInput(form: HTMLFormElement): {
  input?: ExpenseInput;
  fieldErrors: Record<string, string>;
} {
  const fd = new FormData(form);
  const supplier = String(fd.get("supplier") ?? "").trim();
  const date = String(fd.get("date") ?? "").trim();
  const category = String(fd.get("category") ?? "").trim();
  const baseRaw = String(fd.get("base") ?? "").trim();
  const taxRaw = String(fd.get("tax") ?? "").trim();
  const deductible = fd.get("deductible") === "on";
  const recurringRaw = String(fd.get("recurring") ?? "");
  const recurring =
    recurringRaw === "monthly" || recurringRaw === "yearly" ? recurringRaw : null;

  const fieldErrors: Record<string, string> = {};
  if (!supplier) fieldErrors.supplier = "Indica el proveedor.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fieldErrors.date = "Fecha no válida.";
  if (!category) fieldErrors.category = "Elige una categoría.";

  const base = parseEUR(baseRaw);
  const tax = parseEUR(taxRaw);
  if (base === null) fieldErrors.base = "Importe no válido.";
  if (tax === null) fieldErrors.tax = "Importe no válido.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  return {
    input: {
      date,
      supplier,
      category,
      base: base as number,
      tax: tax as number,
      deductible,
      recurring,
    },
    fieldErrors: {},
  };
}

const DEMO_TITLE = "Este gasto no se guardará";
const DEMO_MESSAGE =
  "En la demo los cambios no se persisten. Crea tu cuenta para registrar gastos de verdad.";

/** Confirm / edit form for a single expense. Calls createExpense or updateExpense. */
export function ExpenseForm({
  categories,
  initial,
  demo,
  expenseId,
  suggested = false,
  fileNotice = false,
  cancelHref,
  onCancel,
  onSaved,
  submitLabel = "Guardar gasto",
  embedded = false,
}: {
  categories: readonly string[];
  initial: ExpenseFormInitial;
  demo: boolean;
  /** When set, submits with updateExpense instead of createExpense. */
  expenseId?: string;
  /** Highlight fields as OCR suggestions. */
  suggested?: boolean;
  /** Show “el archivo se guardará pronto”. */
  fileNotice?: boolean;
  cancelHref?: string;
  onCancel?: () => void;
  onSaved?: () => void;
  submitLabel?: string;
  /** Skip the outer Card (e.g. inside a dialog). */
  embedded?: boolean;
}) {
  const baseId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [deductible, setDeductible] = useState(initial.deductible);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const fieldClass = (name: string) => {
    const base = suggested ? FIELD_SUGGESTED : FIELD;
    return fieldErrors[name] ? `${base} ${FIELD_ERROR}` : base;
  };

  async function save() {
    const form = formRef.current;
    if (!form || pending) return;

    const built = buildExpenseInput(form);
    if (!built.input) {
      setFieldErrors(built.fieldErrors);
      setFormError("Revisa los campos marcados.");
      setSuccess(null);
      return;
    }

    setPending(true);
    setFormError(null);
    setFieldErrors({});
    setSuccess(null);

    const result = expenseId
      ? await updateExpense(expenseId, built.input)
      : await createExpense(built.input);

    if (!result.ok) {
      setFormError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      setPending(false);
      return;
    }

    setSuccess(expenseId ? "Gasto actualizado." : "Gasto guardado.");
    setPending(false);
    if (onSaved) {
      onSaved();
      router.refresh();
      return;
    }
    router.push("/app/gastos");
    router.refresh();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  const categoryOptions =
    categories.includes(initial.category) || !initial.category
      ? categories
      : [initial.category, ...categories];

  const body = (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit}>
      {suggested ? (
        <div className="flex gap-2.5 rounded border border-[var(--chip-ok-fg)]/30 bg-[var(--chip-ok-bg)] px-3.5 py-3 text-sm text-[var(--chip-ok-fg)]">
          <span aria-hidden="true">◆</span>
          <span>
            Hemos leído estos datos del ticket. Los campos marcados con{" "}
            <strong>propuesto</strong> son sugerencias: corrige lo que haga falta y confirma.
          </span>
        </div>
      ) : null}

      {fileNotice ? (
        <p className="m-0 rounded border border-border bg-surface-muted px-3.5 py-3 text-sm text-muted">
          El archivo se guardará pronto.
        </p>
      ) : null}

      {formError ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {formError}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="m-0 text-sm text-success">
          {success}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-[13px] font-medium sm:col-span-2">
          <label htmlFor={`${baseId}-supplier`} className="flex flex-wrap items-center gap-1.5">
            Proveedor
            {suggested ? <SuggestedBadge /> : null}
          </label>
          <input
            id={`${baseId}-supplier`}
            name="supplier"
            defaultValue={initial.supplier}
            required
            aria-invalid={Boolean(fieldErrors.supplier)}
            aria-describedby={fieldErrors.supplier ? `${baseId}-supplier-error` : undefined}
            className={fieldClass("supplier")}
          />
          {fieldErrors.supplier ? (
            <FieldError id={`${baseId}-supplier-error`}>{fieldErrors.supplier}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] font-medium">
          <label htmlFor={`${baseId}-date`} className="flex flex-wrap items-center gap-1.5">
            Fecha
            {suggested ? <SuggestedBadge /> : null}
          </label>
          <input
            id={`${baseId}-date`}
            name="date"
            type="date"
            defaultValue={initial.date}
            required
            aria-invalid={Boolean(fieldErrors.date)}
            aria-describedby={fieldErrors.date ? `${baseId}-date-error` : undefined}
            className={fieldClass("date")}
          />
          {fieldErrors.date ? (
            <FieldError id={`${baseId}-date-error`}>{fieldErrors.date}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] font-medium">
          <label htmlFor={`${baseId}-category`} className="flex flex-wrap items-center gap-1.5">
            Categoría
            {suggested ? <SuggestedBadge /> : null}
          </label>
          <select
            id={`${baseId}-category`}
            name="category"
            defaultValue={initial.category}
            onChange={(e) => setDeductible(deductibleByDefaultFor(e.currentTarget.value))}
            aria-invalid={Boolean(fieldErrors.category)}
            aria-describedby={fieldErrors.category ? `${baseId}-category-error` : undefined}
            className={fieldErrors.category ? `${FIELD} ${FIELD_ERROR}` : FIELD}
          >
            {categoryOptions.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {fieldErrors.category ? (
            <FieldError id={`${baseId}-category-error`}>{fieldErrors.category}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] font-medium">
          <label htmlFor={`${baseId}-base`} className="flex flex-wrap items-center gap-1.5">
            Base
            {suggested ? <SuggestedBadge /> : null}
          </label>
          <span
            className={`flex ${
              suggested
                ? "rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40"
                : "rounded border border-border-strong bg-surface"
            } ${fieldErrors.base ? "border-danger" : ""}`}
          >
            <input
              id={`${baseId}-base`}
              name="base"
              defaultValue={initial.base}
              inputMode="decimal"
              required
              aria-invalid={Boolean(fieldErrors.base)}
              aria-describedby={fieldErrors.base ? `${baseId}-base-error` : undefined}
              className="min-w-0 flex-1 border-0 bg-transparent px-2.5 py-2.5 text-right text-sm font-normal text-ink outline-none"
            />
            <span className="px-2.5 py-2.5 text-muted" aria-hidden="true">
              €
            </span>
          </span>
          {fieldErrors.base ? (
            <FieldError id={`${baseId}-base-error`}>{fieldErrors.base}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] font-medium">
          <label htmlFor={`${baseId}-tax`} className="flex flex-wrap items-center gap-1.5">
            Impuesto
            {suggested ? <SuggestedBadge /> : null}
          </label>
          <span
            className={`flex ${
              suggested
                ? "rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40"
                : "rounded border border-border-strong bg-surface"
            } ${fieldErrors.tax ? "border-danger" : ""}`}
          >
            <input
              id={`${baseId}-tax`}
              name="tax"
              defaultValue={initial.tax}
              inputMode="decimal"
              required
              aria-invalid={Boolean(fieldErrors.tax)}
              aria-describedby={fieldErrors.tax ? `${baseId}-tax-error` : undefined}
              className="min-w-0 flex-1 border-0 bg-transparent px-2.5 py-2.5 text-right text-sm font-normal text-ink outline-none"
            />
            <span className="px-2.5 py-2.5 text-muted" aria-hidden="true">
              €
            </span>
          </span>
          {fieldErrors.tax ? (
            <FieldError id={`${baseId}-tax-error`}>{fieldErrors.tax}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] font-medium sm:col-span-2">
          <label htmlFor={`${baseId}-recurring`}>Recurrencia</label>
          <select
            id={`${baseId}-recurring`}
            name="recurring"
            defaultValue={initial.recurring}
            className={FIELD}
          >
            <option value="">Ninguna</option>
            <option value="monthly">Mensual</option>
            <option value="yearly">Anual</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded bg-surface-muted px-3.5 py-3.5">
        <label htmlFor={`${baseId}-deductible`} className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input
            id={`${baseId}-deductible`}
            type="checkbox"
            name="deductible"
            checked={deductible}
            onChange={(e) => setDeductible(e.currentTarget.checked)}
            className="size-[18px]"
          />
          Gasto deducible
        </label>
      </div>

      <div className="flex flex-wrap justify-end gap-2.5">
        {cancelHref ? (
          <ButtonLink href={cancelHref} variant="secondary">
            Descartar
          </ButtonLink>
        ) : null}
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
            Cancelar
          </Button>
        ) : null}
        <DemoGuardButton
          demo={demo}
          variant="primary"
          title={DEMO_TITLE}
          message={DEMO_MESSAGE}
          onAction={save}
        >
          {pending ? "Guardando…" : submitLabel}
        </DemoGuardButton>
      </div>
    </form>
  );

  if (embedded) return body;
  return <Card className="p-[22px]">{body}</Card>;
}
