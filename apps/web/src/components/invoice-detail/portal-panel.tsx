"use client";

import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";

/** Client portal link panel (send/copy are placeholders until the portal ships). */
export function PortalPanel({
  invoiceId,
  invoiceNumber,
  demo,
}: {
  invoiceId: string;
  invoiceNumber: string;
  demo: boolean;
}) {
  const url = `https://pagos.ejemplo.test/p/${invoiceId}-${invoiceNumber}`;
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <Card className="flex flex-col gap-2.5 p-[18px]">
      <h2 className="text-base font-semibold">Portal del cliente</h2>
      <input
        readOnly
        value={url}
        aria-label="Enlace del portal"
        className="min-w-0 rounded border border-border-strong bg-bg px-2.5 py-2.5 text-[13px] text-ink outline-none"
      />
      <DemoGuardButton
        demo={demo}
        variant="secondary"
        className="self-start"
        title="El enlace no se compartirá"
        message="En la demo el portal del cliente es solo una vista previa. Crea tu cuenta para enviar enlaces reales."
        onAction={() => setNotice("Próximamente")}
      >
        Copiar enlace del portal
      </DemoGuardButton>
      {notice && (
        <span role="status" className="text-[13px] text-muted">
          {notice}
        </span>
      )}
      <span className="text-[13px] text-muted">
        El cliente puede descargarla y pagar lo pendiente con tarjeta o transferencia.
      </span>
    </Card>
  );
}
