"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import { respondToQuote } from "@/lib/actions/portal";

const NOTICE = "En la demo no se guardan respuestas. Crea tu cuenta para que tus clientes acepten o rechacen desde el portal.";

/** Accept or reject a quote, with an optional comment for the freelancer. */
export function QuoteResponse({ quoteId, demo }: { quoteId: string; demo: boolean }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(accept: boolean) {
    if (pending) return;
    setPending(accept ? "accept" : "reject");
    setError(null);
    const result = await respondToQuote({ quoteId, accept, comment });
    setPending(null);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  const accept = "min-h-[50px] flex-[2_1_220px] !border-0 !bg-[var(--portal-accent)] text-[15px] font-bold text-white";
  const reject = "min-h-[50px] flex-[1_1_160px] text-[15px]";
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-[13px] font-medium">
        Comentario (opcional)
        <textarea
          rows={3}
          name="comment"
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className="resize-y rounded border border-border-strong bg-bg px-3 py-3 text-sm text-ink outline-none focus:border-[var(--portal-accent)]"
        />
      </label>
      <div className="flex flex-wrap gap-2.5">
        {demo ? (
          <>
            <DemoGuardButton demo variant="primary" className={accept} title="La aceptación no se guardará" message={NOTICE}>
              Aceptar presupuesto
            </DemoGuardButton>
            <DemoGuardButton demo variant="secondary" className={reject} title="El rechazo no se guardará" message={NOTICE}>
              Rechazar
            </DemoGuardButton>
          </>
        ) : (
          <>
            <Button className={accept} disabled={pending !== null} onClick={() => send(true)}>
              {pending === "accept" ? "Enviando…" : "Aceptar presupuesto"}
            </Button>
            <Button variant="secondary" className={reject} disabled={pending !== null} onClick={() => send(false)}>
              {pending === "reject" ? "Enviando…" : "Rechazar"}
            </Button>
          </>
        )}
      </div>
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <span className="text-xs text-muted">Quedarán registradas la fecha, la hora y tu email, y avisaremos a quien te lo ha enviado.</span>
    </div>
  );
}
