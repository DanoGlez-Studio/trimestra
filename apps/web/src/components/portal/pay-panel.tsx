import { formatEUR } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";

/** Side panel of an invoice: what is left to pay and how. Card payments are not available yet. */
export function PayPanel({
  due,
  voided,
  invoiceNumber,
  paymentMethod,
  contact,
  demo,
}: {
  due: number;
  voided: boolean;
  invoiceNumber: string;
  paymentMethod: string;
  /** The freelancer's email, for questions. */
  contact: string;
  demo: boolean;
}) {
  if (voided || due <= 0) {
    return (
      <Card className="flex flex-col gap-3.5 p-[22px]">
        <h2 className="font-display text-lg font-semibold">{voided ? "Factura anulada" : "Factura pagada"}</h2>
        <p className="text-sm leading-relaxed text-muted">
          {voided ? `La factura ${invoiceNumber} está anulada: no tienes que pagarla.` : `No queda importe pendiente en la factura ${invoiceNumber}.`}
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3.5 p-[22px]">
      <h2 className="font-display text-lg font-semibold">Pendiente: {formatEUR(due)}</h2>
      <p className="text-sm leading-relaxed text-ink">
        {paymentMethod ? (
          <>
            Forma de pago: <strong>{paymentMethod}</strong>. Indica el número {invoiceNumber} en el concepto.
          </>
        ) : (
          <>Indica el número {invoiceNumber} en el concepto del pago.</>
        )}
      </p>
      {contact ? (
        <p className="text-sm leading-relaxed text-muted">
          ¿Dudas con el pago? Escribe a{" "}
          <a href={`mailto:${contact}`} className="font-semibold text-[var(--portal-accent)]">
            {contact}
          </a>
          .
        </p>
      ) : null}
      {demo ? (
        <DemoGuardButton
          demo
          variant="primary"
          className="min-h-12 w-full !border-0 !bg-[var(--portal-accent)] text-[15px] font-bold text-white"
          title="Este pago no se cobrará"
          message="El pago con tarjeta desde el portal todavía no está disponible."
        >
          Pagar {formatEUR(due)}
        </DemoGuardButton>
      ) : null}
    </Card>
  );
}
