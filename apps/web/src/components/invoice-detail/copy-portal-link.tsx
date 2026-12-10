"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";

/** Read-only portal URL with a copy button. */
export function CopyPortalLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={url}
        aria-label="Enlace del portal"
        className="min-w-0 flex-1 rounded border border-border-strong bg-bg px-2.5 py-2.5 text-[13px] text-ink outline-none"
      />
      <button type="button" className={buttonClass("secondary", "shrink-0 px-3 text-[13px]")} onClick={handleCopy}>
        {copied ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}
