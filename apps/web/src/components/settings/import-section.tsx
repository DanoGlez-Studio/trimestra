"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { TextSelect } from "./field";

const ACCEPT =
  ".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

const COLUMN_MAP = [
  { source: '"Cliente"', target: "→ Cliente" },
  { source: '"Ene"…"Dic"', target: "→ Ingresos por mes" },
  { source: '"Desgrabar"', target: "→ Gasto deducible" },
] as const;

/** CSV / spreadsheet drop zone with a column-mapping preview. */
export function ImportSection({ demo }: { demo: boolean }) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  function assignFile(next: File | null) {
    setFile(next);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    assignFile(event.dataTransfer.files?.[0] ?? null);
  }

  return (
    <div className="flex flex-col gap-3.5">
      <h2 className="m-0 text-xl font-semibold text-ink">Importar desde hojas de cálculo</h2>
      <p className="m-0 text-sm text-muted">
        Sube tu hoja &quot;Autónomo&quot; o las de facturas en CSV o XLSX. Te pedimos qué columna es cada
        dato y te enseñamos el resultado antes de importar.
      </p>

      <div
        role="button"
        tabIndex={0}
        aria-controls={inputId}
        aria-label="Arrastra aquí un CSV o una hoja de cálculo, o pulsa para elegir un archivo"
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
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging
            ? "border-action bg-surface-muted"
            : "border-border-strong bg-surface hover:border-action/60"
        }`}
      >
        <span className="text-sm font-medium text-ink">
          {file ? file.name : "Arrastra un CSV o XLSX aquí"}
        </span>
        <span className="text-[13px] text-muted">
          {file ? "Pulsa para cambiar de archivo" : "o pulsa para elegir un archivo"}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          aria-label="Archivo CSV o XLSX"
          tabIndex={-1}
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => assignFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
        {COLUMN_MAP.map((row) => (
          <div key={row.source} className="contents">
            <span className="bg-bg px-2.5 py-2.5 font-mono text-ink">{row.source}</span>
            <TextSelect defaultValue={row.target} aria-label={`Mapeo de ${row.source}`}>
              <option value={row.target}>{row.target}</option>
              <option value="→ Ignorar">→ Ignorar</option>
            </TextSelect>
          </div>
        ))}
      </div>

      <DemoGuardButton
        demo={demo}
        variant="primary"
        className="self-start"
        title="La importación no se ejecutará"
        message="En la demo no se importan datos. Crea tu cuenta para subir hojas de cálculo y mapear columnas."
      >
        Revisar {file ? "filas" : "148 filas"}
      </DemoGuardButton>
    </div>
  );
}
