"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonClass } from "@/components/ui/button";
import { setContractStatus } from "@/lib/actions/contracts";
import { MAX_SIGNED_FILE_MB } from "@/lib/contracts/fields";
import { RECEIPT_ACCEPT } from "@/lib/receipts/files";
import { FIELD, LABEL } from "./form-classes";

/** Dialog to mark a contract as signed and optionally upload the signed copy. */
export function SignedDialog({
  open,
  contractId,
  alreadySigned = false,
  onClose,
}: {
  open: boolean;
  contractId: string;
  alreadySigned?: boolean;
  onClose: () => void;
}) {
  const baseId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={`${baseId}-title`}
      className="m-auto w-[480px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
    >
      {open ? (
        <SignedForm
          baseId={baseId}
          contractId={contractId}
          alreadySigned={alreadySigned}
          onClose={onClose}
        />
      ) : null}
    </dialog>
  );
}

function SignedForm({
  baseId,
  contractId,
  alreadySigned,
  onClose,
}: {
  baseId: string;
  contractId: string;
  alreadySigned: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    if (pending) return;
    setError(null);

    if (alreadySigned && !file) {
      setError("Elige un archivo.");
      return;
    }

    if (file && file.size > MAX_SIGNED_FILE_MB * 1024 * 1024) {
      setError(`El archivo ocupa más de ${MAX_SIGNED_FILE_MB} MB.`);
      return;
    }

    setPending(true);
    try {
      if (file) {
        const body = new FormData();
        body.set("file", file);
        const response = await fetch(`/app/contratos/${encodeURIComponent(contractId)}/firmado`, {
          method: "POST",
          body,
        });
        const result = (await response.json()) as { ok?: boolean; error?: string };
        if (!response.ok) {
          setError(result.error ?? "No hemos podido subir el archivo.");
          setPending(false);
          return;
        }
      } else {
        const result = await setContractStatus(contractId, "signed");
        if (!result.ok) {
          setError(result.error);
          setPending(false);
          return;
        }
      }
      onClose();
      router.refresh();
    } catch {
      setError("No hemos podido subir el archivo. Comprueba tu conexión.");
    }
    setPending(false);
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <strong id={`${baseId}-title`} className="font-display text-[22px]">
        Contrato firmado
      </strong>

      <p className="m-0 text-sm leading-relaxed text-muted">
        Si tienes el contrato firmado en PDF o en foto, súbelo para guardarlo con el contrato. Es
        opcional.
      </p>

      {error ? (
        <p role="alert" className="m-0 rounded border border-[#f5c2c2] bg-[#fde7e7] px-3 py-2.5 text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      <div className={LABEL}>
        <label htmlFor={`${baseId}-file`}>Copia firmada (PDF, JPG, PNG o WebP)</label>
        <input
          id={`${baseId}-file`}
          type="file"
          accept={RECEIPT_ACCEPT}
          disabled={pending}
          className={FIELD}
          onChange={(event) => {
            const chosen = event.target.files?.[0] ?? null;
            setError(null);
            if (chosen && chosen.size > MAX_SIGNED_FILE_MB * 1024 * 1024) {
              setError(`El archivo ocupa más de ${MAX_SIGNED_FILE_MB} MB.`);
              setFile(null);
              event.target.value = "";
              return;
            }
            setFile(chosen);
          }}
        />
        {file ? <span className="text-xs font-normal text-muted">Archivo elegido: {file.name}</span> : null}
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button type="button" className={buttonClass("secondary")} onClick={onClose} disabled={pending}>
          Cancelar
        </button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Guardando…" : alreadySigned ? "Guardar copia" : "Marcar como firmado"}
        </Button>
      </div>
    </form>
  );
}
