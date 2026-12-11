"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { buttonClass, type ButtonVariant } from "@/components/ui/button";

/**
 * A button for an action that would leave the app (send an email, invite to the
 * portal, charge a payment, change plan) or that is not persisted yet. In the
 * demo it opens the "this won't be sent" notice from the design instead.
 *
 * `demo` comes from the server (`isDemo()`); when false, `onAction` runs. A
 * button without `onAction` is a feature that does not exist yet: real accounts
 * get a notice that says so, never a button that does nothing.
 */
export function DemoGuardButton({
  demo,
  title,
  message,
  children,
  variant = "secondary",
  className = "",
  onAction,
}: {
  demo: boolean;
  /** Notice title, e.g. "Este email no se enviará". */
  title: string;
  message: string;
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
  onAction?: () => void;
}) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={buttonClass(variant, className)}
        onClick={() => (demo || !onAction ? setOpen(true) : onAction())}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-labelledby={titleId}
        className="m-auto w-[440px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
      >
        <div className="flex flex-col gap-3">
          <span className="self-start bg-[#fff4d6] px-[7px] py-[3px] text-[11px] font-bold tracking-[.08em] text-[#7a4f00]">
            {demo ? "DEMO" : "PRÓXIMAMENTE"}
          </span>
          <strong id={titleId} className="font-display text-[22px]">
            {demo ? title : "Todavía no está disponible"}
          </strong>
          <p className="text-sm leading-relaxed text-muted">
            {demo ? message : "En Novedades puedes ver qué estamos preparando."}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={buttonClass("secondary")} onClick={() => setOpen(false)}>
              Cerrar
            </button>
            <Link
              href={demo ? "/registro" : "/app/novedades"}
              className={buttonClass("primary")}
              onClick={() => setOpen(false)}
            >
              {demo ? "Crear mi cuenta" : "Ver Novedades"}
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
