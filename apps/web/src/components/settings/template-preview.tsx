"use client";

import { useEffect, useState } from "react";
import type { DocumentKind, DocumentTemplate } from "@/lib/pdf/template";

const DEBOUNCE_MS = 500;

/** The real PDF of a sample document, redrawn shortly after each change. */
export function TemplatePreview({
  kind,
  template,
  logo,
}: {
  kind: DocumentKind;
  template: DocumentTemplate;
  logo: string | null;
}) {
  const body = JSON.stringify({ kind, template, logo });
  const [result, setResult] = useState<{ body: string; url: string | null } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/app/ajustes/vista-previa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: controller.signal,
        });
        const isPdf = response.ok && response.headers.get("Content-Type") === "application/pdf";
        const url = isPdf ? URL.createObjectURL(await response.blob()) : null;
        if (controller.signal.aborted) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        // After a failure the last good preview stays on screen.
        setResult((previous) => ({ body, url: url ?? previous?.url ?? null }));
        setFailed(!url);
      } catch {
        if (controller.signal.aborted) return;
        setResult((previous) => ({ body, url: previous?.url ?? null }));
        setFailed(true);
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [body]);

  const url = result?.url ?? null;
  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  const loading = result?.body !== body;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-5 items-center justify-between gap-3 text-[13px] text-muted">
        <span role="status">
          {loading
            ? "Actualizando…"
            : failed
              ? "No hemos podido crear la vista previa. Revisa los campos."
              : "Vista previa con datos de ejemplo"}
        </span>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="shrink-0 font-semibold text-link">
            Ver en grande
          </a>
        ) : null}
      </div>
      <div className="aspect-[210/297] w-full border border-border bg-surface-muted">
        {url ? (
          <iframe
            key={url}
            title="Vista previa"
            src={`${url}#toolbar=0&navpanes=0&view=FitH`}
            className="size-full border-0"
          />
        ) : null}
      </div>
    </div>
  );
}
