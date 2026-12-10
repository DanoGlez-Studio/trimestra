"use client";

import { useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const ACCEPTED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const ACCEPT_ATTR = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

export interface ExpenseSuggestion {
  supplier: string;
  date: string;
  base: string;
  tax: string;
  category: string;
  deductible: boolean;
}

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_TYPES.has(file.type)) return true;
  const name = file.name.toLowerCase();
  return name.endsWith(".pdf") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png");
}

export function ExpenseQuickAdd({
  categories,
  suggestion,
  demo,
}: {
  categories: readonly string[];
  suggestion: ExpenseSuggestion;
  demo: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deductible, setDeductible] = useState(suggestion.deductible);

  function assignFile(next: File | null) {
    if (!next) {
      setFile(null);
      setError(null);
      return;
    }
    if (!isAcceptedFile(next)) {
      setError("Solo se admiten PDF, JPG o PNG.");
      return;
    }
    setError(null);
    setFile(next);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    assignFile(dropped);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  if (!file) {
    return (
      <div className="flex flex-col gap-4">
        <div
          role="button"
          tabIndex={0}
          aria-controls={inputId}
          aria-label="Arrastra aquí el PDF o la foto del ticket, o pulsa para elegir un archivo"
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setDragging(false);
            }
          }}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded border-2 border-dashed px-6 py-14 text-center transition-colors ${
            dragging
              ? "border-action bg-surface-muted"
              : "border-border-strong bg-surface hover:border-action/60"
          }`}
        >
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="text-action"
            aria-hidden="true"
          >
            <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
          </svg>
          <div className="flex flex-col gap-1">
            <strong className="text-[15px] text-ink">Arrastra aquí el PDF o la foto del ticket</strong>
            <span className="text-[13px] text-muted">PDF, JPG o PNG. También puedes elegirlo desde el teclado.</span>
          </div>
          <span className="text-sm font-medium text-link">Elegir archivo</span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPT_ATTR}
            className="sr-only"
            onChange={(e) => assignFile(e.currentTarget.files?.[0] ?? null)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div>
          <ButtonLink href="/app/gastos" variant="secondary">
            Cancelar
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[13px] text-muted">Archivo seleccionado</span>
          <strong className="truncate text-sm text-ink">{file.name}</strong>
        </div>
        <Button
          variant="secondary"
          className="min-h-10"
          onClick={() => {
            assignFile(null);
            if (inputRef.current) inputRef.current.value = "";
          }}
        >
          Cambiar archivo
        </Button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPT_ATTR}
          className="sr-only"
          onChange={(e) => assignFile(e.currentTarget.files?.[0] ?? null)}
        />
      </Card>

      <Card className="p-[22px]">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex gap-2.5 rounded border border-[var(--chip-ok-fg)]/30 bg-[var(--chip-ok-bg)] px-3.5 py-3 text-sm text-[var(--chip-ok-fg)]">
            <span aria-hidden="true">◆</span>
            <span>
              Hemos leído estos datos del ticket. Los campos marcados con{" "}
              <strong>propuesto</strong> son sugerencias: corrige lo que haga falta y confirma.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[13px] font-medium sm:col-span-2">
              <span className="flex flex-wrap items-center gap-1.5">
                Proveedor
                <SuggestedBadge />
              </span>
              <input
                name="supplier"
                defaultValue={suggestion.supplier}
                required
                className="rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40 px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              <span className="flex flex-wrap items-center gap-1.5">
                Fecha
                <SuggestedBadge />
              </span>
              <input
                name="date"
                type="date"
                defaultValue={suggestion.date}
                required
                className="rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40 px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              <span className="flex flex-wrap items-center gap-1.5">
                Categoría
                <SuggestedBadge />
              </span>
              <select
                name="category"
                defaultValue={suggestion.category}
                className="rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              <span className="flex flex-wrap items-center gap-1.5">
                Base
                <SuggestedBadge />
              </span>
              <span className="flex rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40">
                <input
                  name="base"
                  defaultValue={suggestion.base}
                  inputMode="decimal"
                  required
                  className="min-w-0 flex-1 border-0 bg-transparent px-2.5 py-2.5 text-right text-sm font-normal text-ink outline-none"
                />
                <span className="px-2.5 py-2.5 text-muted">€</span>
              </span>
            </label>

            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              <span className="flex flex-wrap items-center gap-1.5">
                Impuesto
                <SuggestedBadge />
              </span>
              <span className="flex rounded border border-[var(--chip-ok-fg)]/50 bg-[var(--chip-ok-bg)]/40">
                <input
                  name="tax"
                  defaultValue={suggestion.tax}
                  inputMode="decimal"
                  required
                  className="min-w-0 flex-1 border-0 bg-transparent px-2.5 py-2.5 text-right text-sm font-normal text-ink outline-none"
                />
                <span className="px-2.5 py-2.5 text-muted">€</span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded bg-surface-muted px-3.5 py-3.5">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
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
            <ButtonLink href="/app/gastos" variant="secondary">
              Descartar
            </ButtonLink>
            <DemoGuardButton
              demo={demo}
              variant="primary"
              title="Este gasto no se guardará"
              message="En la demo los cambios no se persisten. Crea tu cuenta para registrar gastos de verdad."
            >
              Guardar gasto
            </DemoGuardButton>
          </div>
        </form>
      </Card>
    </div>
  );
}

function SuggestedBadge() {
  return (
    <span className="rounded bg-[var(--chip-ok-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--chip-ok-fg)]">
      propuesto
    </span>
  );
}
