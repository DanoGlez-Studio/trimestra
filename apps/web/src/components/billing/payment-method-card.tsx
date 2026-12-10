import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import type { DemoSubscription } from "./demo-subscription";

/** Placeholder summary of the payment method on file. */
export function PaymentMethodCard({
  paymentMethod,
  demo,
}: {
  paymentMethod: DemoSubscription["paymentMethod"];
  demo: boolean;
}) {
  return (
    <Card className="flex flex-col gap-2.5 p-5">
      <h2 className="m-0 text-base font-semibold text-ink">Método de pago</h2>
      <span className="text-sm text-ink">
        {paymentMethod.brand} terminada en {paymentMethod.last4} · caduca {paymentMethod.expMonth}/
        {paymentMethod.expYear}
      </span>
      <DemoGuardButton
        demo={demo}
        variant="ghost"
        className="self-start px-0"
        title="El método de pago no se actualizará"
        message="En la demo no se conecta con la pasarela de pagos. Crea tu cuenta en la versión alojada para cambiar la tarjeta o el SEPA."
      >
        Actualizar
      </DemoGuardButton>
    </Card>
  );
}
