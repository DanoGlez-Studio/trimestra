"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";

/** Picks the file by clicking, with the keyboard or by dropping it. */
export function FileDrop({ reading, onFile }: { reading: boolean; onFile: (file: File) => void }) {
  const [dragging, setDragging] = useState(false);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = ""; // so the same file can be chosen again
    if (file) onFile(file);
  }

  function drag(event: DragEvent<HTMLLabelElement>, over: boolean) {
    event.preventDefault();
    setDragging(over);
  }

  function drop(event: DragEvent<HTMLLabelElement>) {
    drag(event, false);
    const file = event.dataTransfer.files[0];
    if (file && !reading) onFile(file);
  }

  return (
    <label
      onDragEnter={(event) => drag(event, true)}
      onDragOver={(event) => drag(event, true)}
      onDragLeave={(event) => drag(event, false)}
      onDrop={drop}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:border-action ${
        dragging ? "border-action bg-surface-muted" : "border-border-strong bg-surface hover:border-action/60"
      }`}
    >
      <span className="text-sm font-medium text-ink" aria-live="polite">
        {reading ? "Leyendo…" : "Arrastra aquí tu Excel o CSV"}
      </span>
      <span className="text-[13px] text-muted">o pulsa para elegir un archivo</span>
      <input
        type="file"
        aria-label="Archivo Excel o CSV"
        accept=".xlsx,.csv,.tsv"
        disabled={reading}
        onChange={choose}
        className="sr-only"
      />
    </label>
  );
}
