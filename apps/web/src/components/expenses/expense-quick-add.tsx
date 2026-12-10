"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { deductibleByDefaultFor } from "@trimestra/core";
import { ExpenseForm, type ExpenseFormInitial } from "./expense-form";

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

type Stage =
  | { kind: "upload" }
  | { kind: "form"; file: File | null; suggested: boolean; initial: ExpenseFormInitial };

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
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: "upload" });

  const suggestedInitial: ExpenseFormInitial = {
    supplier: suggestion.supplier,
    date: suggestion.date,
    base: suggestion.base,
    tax: suggestion.tax,
    category: suggestion.category,
    deductible: suggestion.deductible,
    recurring: "",
  };

  const blankCategory = categories[0] ?? suggestion.category ?? "Otros";
  const blankInitial: ExpenseFormInitial = {
    supplier: "",
    date: suggestion.date,
    base: "",
    tax: "",
    category: blankCategory,
    deductible: deductibleByDefaultFor(blankCategory),
    recurring: "",
  };

  function assignFile(next: File | null) {
    if (!next) {
      setError(null);
      setStage({ kind: "upload" });
      return;
    }
    if (!isAcceptedFile(next)) {
      setError("Solo se admiten PDF, JPG o PNG.");
      return;
    }
    setError(null);
    setStage({ kind: "form", file: next, suggested: true, initial: suggestedInitial });
  }

  function addWithoutReceipt() {
    setError(null);
    setStage({ kind: "form", file: null, suggested: false, initial: blankInitial });
  }

  function resetToUpload() {
    setStage({ kind: "upload" });
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  if (stage.kind === "form") {
    return (
      <div className="flex flex-col gap-4">
        {stage.file ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] text-muted">Archivo seleccionado</span>
              <strong className="truncate text-sm text-ink">{stage.file.name}</strong>
            </div>
            <Button variant="secondary" className="min-h-10" onClick={resetToUpload}>
              Cambiar archivo
            </Button>
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept={ACCEPT_ATTR}
              aria-label="Cambiar archivo del ticket"
              className="sr-only"
              onChange={(e) => assignFile(e.currentTarget.files?.[0] ?? null)}
            />
          </Card>
        ) : null}

        <ExpenseForm
          key={stage.file?.name ?? "manual"}
          categories={categories}
          initial={stage.initial}
          demo={demo}
          suggested={stage.suggested}
          fileNotice={Boolean(stage.file)}
          cancelHref="/app/gastos"
          submitLabel="Guardar gasto"
        />
      </div>
    );
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    assignFile(dropped);
  }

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
          aria-label="Elegir archivo del ticket (PDF, JPG o PNG)"
          className="sr-only"
          onChange={(e) => assignFile(e.currentTarget.files?.[0] ?? null)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/app/gastos" variant="secondary">
          Cancelar
        </ButtonLink>
        <Button type="button" variant="secondary" onClick={addWithoutReceipt}>
          Añadir sin ticket
        </Button>
      </div>
    </div>
  );
}
