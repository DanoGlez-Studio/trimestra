"use client";

import { useRef, useState, type DragEvent } from "react";
import type { ReceiptUpload } from "@/app/app/gastos/justificante/route";
import { MAX_RECEIPT_MB, RECEIPT_ACCEPT } from "@/lib/receipts/files";

/** Drop zone that uploads a receipt and returns what was read from it. */
export function ReceiptUploadZone({
  onUploaded,
  label = "Arrastra aquí la foto o el PDF del ticket",
}: {
  onUploaded: (upload: Required<Pick<ReceiptUpload, "receiptId">> & ReceiptUpload, preview: string | null) => void;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    if (busy) return;
    if (file.size > MAX_RECEIPT_MB * 1024 * 1024) {
      setError(`El archivo ocupa más de ${MAX_RECEIPT_MB} MB.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/app/gastos/justificante", { method: "POST", body });
      const result = (await response.json()) as ReceiptUpload;
      if (!response.ok || !result.receiptId) setError(result.error ?? "No hemos podido subir el archivo.");
      else onUploaded({ ...result, receiptId: result.receiptId }, file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
    } catch {
      setError("No hemos podido subir el archivo. Comprueba tu conexión.");
    }
    setBusy(false);
  }

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void upload(file);
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:border-action ${
          dragging ? "border-action bg-surface-muted" : "border-border-strong bg-surface hover:border-action/60"
        }`}
      >
        <span className="text-sm font-medium text-ink" aria-live="polite">
          {busy ? "Leyendo el ticket…" : label}
        </span>
        <span className="text-[13px] text-muted">o pulsa para hacer una foto o elegir un archivo</span>
        <input
          ref={input}
          type="file"
          accept={RECEIPT_ACCEPT}
          capture="environment"
          disabled={busy}
          aria-label="Foto o PDF del ticket"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
