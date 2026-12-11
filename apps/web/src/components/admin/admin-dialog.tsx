"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, type ButtonVariant } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions/common";

/**
 * A button that asks for confirmation, or for some data, before running a
 * server action. It stays open when the action fails, to show why.
 */
export function ActionDialogButton({
  label,
  title,
  confirmLabel,
  variant = "secondary",
  confirmVariant = "primary",
  action,
  onDone,
  children,
}: {
  label: string;
  title: string;
  confirmLabel: string;
  variant?: ButtonVariant;
  confirmVariant?: ButtonVariant;
  action: () => Promise<ActionResult>;
  onDone?: () => void;
  children: ReactNode | ((fieldErrors: Record<string, string>) => ReactNode);
}) {
  const titleId = useId();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function run() {
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    try {
      const result = await action();
      if (result.ok) {
        setOpen(false);
        onDone?.();
        router.refresh();
      } else {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
      }
    } catch {
      setError("No sabemos si se ha guardado. Recarga la página y compruébalo antes de repetirlo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        variant={variant}
        onClick={() => {
          setError(null);
          setFieldErrors({});
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-labelledby={titleId}
        className="m-auto w-[480px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
      >
        {open && (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run();
            }}
          >
            <strong id={titleId} className="font-display text-[22px]">
              {title}
            </strong>
            {typeof children === "function" ? children(fieldErrors) : children}
            {error && (
              <p role="alert" className="m-0 text-sm text-danger">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
                Cancelar
              </Button>
              <Button type="submit" variant={confirmVariant} disabled={pending}>
                {pending ? "Guardando…" : confirmLabel}
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
