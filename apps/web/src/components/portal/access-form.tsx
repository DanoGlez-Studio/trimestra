"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import { requestPortalLink } from "@/lib/actions/portal";
import { PortalLogo } from "./portal-logo";
import { DEFAULT_CLIENT_ID } from "./theme";

const INPUT =
  "min-h-11 rounded border border-border-strong bg-bg px-3 text-sm text-ink outline-none focus:border-[var(--portal-accent)]";
const MAIN = "min-h-12 w-full !border-0 !bg-[var(--portal-accent)] text-[15px] font-semibold text-white";

/**
 * Access to the portal of one freelancer. Without `workspaceId` (somebody who
 * arrived without a link) it only explains how to get in.
 */
export function AccessForm({
  brandName,
  logo,
  workspaceId,
  notice,
  demo,
}: {
  brandName: string | null;
  logo?: string | null;
  workspaceId: string | null;
  /** Why they are here: an expired link, for example. */
  notice?: string;
  demo: boolean;
}) {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !workspaceId) return;
    setPending(true);
    setError(null);
    const result = await requestPortalLink(workspaceId, email);
    setPending(false);
    if (result.ok) setSent(true);
    else setError(result.error);
  }

  return (
    <div className="flex w-full max-w-[420px] flex-col gap-[18px] rounded border border-border bg-surface p-8 shadow-[0_20px_50px_rgba(60,30,120,0.08)] max-sm:p-6">
      <PortalLogo name={brandName} logo={logo} className="h-[52px] max-w-[200px]" />
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-2xl font-bold">Accede a tus documentos</h1>
        <p className="text-sm leading-relaxed text-muted">
          {brandName ? (
            <>
              Facturas y presupuestos de <strong className="text-ink">{brandName}</strong>.
            </>
          ) : (
            "Entra con el botón «Ver mis documentos» del correo que te llegó con tu factura."
          )}
        </p>
      </div>
      {notice ? (
        <p role="status" className="m-0 rounded bg-surface-muted px-3 py-2.5 text-sm text-ink">
          {notice}
        </p>
      ) : null}

      {sent ? (
        <p role="status" className="m-0 text-sm leading-relaxed text-ink">
          Si <strong>{email}</strong> es el email con el que te conoce {brandName}, te llegará un enlace en unos minutos.
          Revisa también la carpeta de spam.
        </p>
      ) : workspaceId || demo ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            Tu email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="tu@empresa.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={INPUT}
            />
          </label>
          {demo ? (
            <DemoGuardButton
              demo
              variant="primary"
              className={MAIN}
              title="Este email no se enviará"
              message="En la demo no se envían enlaces de acceso. Crea tu cuenta para que tus clientes entren al portal con un enlace."
            >
              Enviarme el enlace
            </DemoGuardButton>
          ) : (
            <Button type="submit" className={MAIN} disabled={pending}>
              {pending ? "Enviando…" : "Enviarme el enlace"}
            </Button>
          )}
          {error ? (
            <p role="alert" className="m-0 text-sm text-danger">
              {error}
            </p>
          ) : null}
          {demo ? (
            <Link
              href={`/portal/documentos?cliente=${DEFAULT_CLIENT_ID}`}
              className="min-h-10 text-center text-sm font-semibold text-[var(--portal-accent)] no-underline hover:underline"
            >
              Entrar como cliente de ejemplo
            </Link>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
