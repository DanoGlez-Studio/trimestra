import { Card } from "@/components/ui/card";
import { BillingPortalButton } from "./billing-portal-button";

/** Summary of the payment method on file. */
export function PaymentMethodCard({
  paymentMethod,
  demo,
}: {
  paymentMethod: string | null;
  demo: boolean;
}) {
  return (
    <Card className="flex flex-col gap-2.5 p-5">
      <h2 className="m-0 text-base font-semibold text-ink">Método de pago</h2>
      <span className="text-sm text-ink">
        {paymentMethod ?? "Consúltalo en la página segura de pagos."}
      </span>
      <BillingPortalButton
        demo={demo}
        variant="ghost"
        className="-ml-2 self-start"
        title="El método de pago no se actualizará"
        message="En la demo no se conecta con la pasarela de pagos. Crea tu cuenta en la versión alojada para cambiar la tarjeta o el SEPA."
      >
        Actualizar
      </BillingPortalButton>
    </Card>
  );
}
