"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/ui/button";

/** A value to copy elsewhere. It stays selectable in case the browser blocks the clipboard. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const id = useId();
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copiado.");
    } catch {
      setStatus("No se ha podido copiar. Selecciona el texto y cópialo tú.");
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          readOnly
          value={value}
          onFocus={(event) => event.target.select()}
          className="min-w-0 flex-1 rounded border border-border-strong bg-surface-muted px-2.5 py-2.5 font-mono text-[13px] text-ink outline-none focus:border-action"
        />
        <button type="button" className={buttonClass("secondary")} onClick={() => void copy()}>
          Copiar
        </button>
      </div>
      <span role="status" className="min-h-[18px] text-[13px] text-muted">
        {status}
      </span>
    </div>
  );
}
