import { Card } from "@/components/ui/card";
import { CopyPortalLink } from "./copy-portal-link";

/** Client portal link panel. */
export function PortalPanel({ invoiceId, invoiceNumber }: { invoiceId: string; invoiceNumber: string }) {
  const url = `https://pagos.ejemplo.test/p/${invoiceId}-${invoiceNumber}`;

  return (
    <Card className="flex flex-col gap-2.5 p-[18px]">
      <h2 className="text-base font-semibold">Portal del cliente</h2>
      <CopyPortalLink url={url} />
      <span className="text-[13px] text-muted">
        El cliente puede descargarla y pagar lo pendiente con tarjeta o transferencia.
      </span>
    </Card>
  );
}
