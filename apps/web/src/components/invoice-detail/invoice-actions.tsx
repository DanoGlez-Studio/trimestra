"use client";

import type { InvoiceStatus } from "@trimestra/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { buttonClass } from "@/components/ui/button";
import { duplicateInvoice, issueInvoice, voidInvoice, sendInvoiceEmail } from "@/lib/actions/invoices";

const DEMO_TITLE = "Esta acción no se guardará";
const DEMO_MESSAGE =
  "En la demo los cambios no se persisten. Crea tu cuenta para gestionar facturas de verdad.";

/** Header actions for the invoice detail screen (draft vs issued). */
export function InvoiceActions({
  demo,
  invoiceId,
  displayStatus,
  today,
}: {
  demo: boolean;
  invoiceId: string;
  displayStatus: InvoiceStatus;
  today: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isDraft = displayStatus === "draft";
  const isVoid = displayStatus === "void";

  async function run(key: string, action: () => Promise<void>) {
    if (pending) return;
    setPending(key);
    setError(null);
    setNotice(null);
    try {
      await action();
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col lg:items-end gap-2">
      <div className="flex flex-wrap items-center lg:justify-end gap-2">
        <Link
          href={`/app/facturas/${invoiceId}/pdf?download=1`}
          className={buttonClass("secondary")}
        >
          Descargar PDF
        </Link>
        <Link
          href={`/app/facturas/${invoiceId}/pdf`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("ghost")}
        >
          Ver PDF
        </Link>

        {isDraft ? (
          <>
            <Link href={`/app/facturas/${invoiceId}/editar`} className={buttonClass("secondary")}>
              Editar
            </Link>
            <DemoGuardButton
              demo={demo}
              variant="primary"
              title={DEMO_TITLE}
              message={DEMO_MESSAGE}
              onAction={() =>
                void run("issue", async () => {
                  const result = await issueInvoice(invoiceId);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  setNotice(`Factura emitida como ${result.data.number}.`);
                  router.refresh();
                })
              }
            >
              {pending === "issue" ? "Emitiendo…" : "Emitir"}
            </DemoGuardButton>
            <DemoGuardButton
              demo={demo}
              variant="danger"
              title={DEMO_TITLE}
              message={DEMO_MESSAGE}
              onAction={() => {
                if (
                  !window.confirm("¿Eliminar este borrador? Esta acción no se puede deshacer.")
                ) {
                  return;
                }
                void run("delete", async () => {
                  const result = await voidInvoice(invoiceId);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  router.push("/app/facturas");
                  router.refresh();
                });
              }}
            >
              {pending === "delete" ? "Eliminando…" : "Eliminar borrador"}
            </DemoGuardButton>
          </>
        ) : (
          <>
            <DemoGuardButton
              demo={demo}
              variant="secondary"
              title={DEMO_TITLE}
              message={DEMO_MESSAGE}
              onAction={() =>
                void run("duplicate", async () => {
                  const result = await duplicateInvoice(invoiceId, today);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  router.push(`/app/facturas/${result.data.id}`);
                  router.refresh();
                })
              }
            >
              {pending === "duplicate" ? "Duplicando…" : "Duplicar"}
            </DemoGuardButton>
            {!isVoid && (
              <DemoGuardButton
                demo={demo}
                variant="danger"
                title={DEMO_TITLE}
                message={DEMO_MESSAGE}
                onAction={() => {
                  if (
                    !window.confirm(
                      "¿Anular esta factura? Conservará su número pero quedará anulada.",
                    )
                  ) {
                    return;
                  }
                  void run("void", async () => {
                    const result = await voidInvoice(invoiceId);
                    if (!result.ok) {
                      setError(result.error);
                      return;
                    }
                    setNotice("Factura anulada.");
                    router.refresh();
                  });
                }}
              >
                {pending === "void" ? "Anulando…" : "Anular"}
              </DemoGuardButton>
            )}
          </>
        )}

        {!isDraft && !isVoid && (
          <DemoGuardButton
            demo={demo}
            variant="secondary"
            title="Este email no se enviará"
            message="En la demo no se envían correos. Crea tu cuenta para mandar facturas a tus clientes."
            onAction={() =>
              run("email", async () => {
                const result = await sendInvoiceEmail(invoiceId);
                if (!result.ok) {
                  setError(result.error);
                  return;
                }
                setNotice(
                  result.data.delivered
                    ? `Factura enviada a ${result.data.to}.`
                    : `El email para ${result.data.to} se ha dejado en el registro del servidor: falta configurar el correo (SMTP).`,
                );
              })
            }
          >
            {pending === "email" ? "Enviando…" : "Enviar por email"}
          </DemoGuardButton>
        )}
      </div>

      {error && (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="m-0 text-sm text-success">
          {notice}
        </p>
      )}
    </div>
  );
}
