"use client";

import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import { createClientPortalLink } from "@/lib/actions/portal";
import { CopyPortalLink } from "./copy-portal-link";

/** A link for the client of this invoice to see it, with all their documents, in the portal. */
export function PortalPanel({ clientId, demo, available }: { clientId: string; demo: boolean; available: boolean }) {
  const [link, setLink] = useState<{ url: string; days: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function create() {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await createClientPortalLink(clientId);
    setPending(false);
    if (result.ok) setLink(result.data);
    else setError(result.error);
  }

  return (
    <Card className="flex flex-col gap-2.5 p-[18px]">
      <h2 className="text-base font-semibold">Portal del cliente</h2>
      {!available ? (
        <span className="text-[13px] text-muted">
          Con el plan Pro tus clientes ven y descargan sus facturas y presupuestos, y aceptan presupuestos online.
        </span>
      ) : link ? (
        <>
          <CopyPortalLink url={link.url} />
          <span className="text-[13px] text-muted">
            Funciona {link.days} días. Quien lo tenga verá todas las facturas y presupuestos de este cliente: envíaselo solo a él.
          </span>
        </>
      ) : (
        <>
          <span className="text-[13px] text-muted">
            Al enviar la factura por email, el cliente recibe un botón para entrar. También puedes crear un enlace y mandárselo tú.
          </span>
          <DemoGuardButton
            demo={demo}
            variant="secondary"
            className="self-start"
            title="El enlace no se creará"
            message="En la demo el portal del cliente es solo una vista previa. Crea tu cuenta para enviar enlaces reales."
            onAction={create}
          >
            {pending ? "Creando…" : "Crear enlace al portal"}
          </DemoGuardButton>
        </>
      )}
      {error ? (
        <span role="alert" className="text-[13px] text-danger">
          {error}
        </span>
      ) : null}
    </Card>
  );
}
