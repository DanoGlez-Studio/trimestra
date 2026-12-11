import { formatDate } from "@trimestra/core";
import { BillingPortalButton } from "./billing-portal-button";
import { daysUntil, type SubscriptionView } from "./subscription-view";

/** Top banner for trial remaining days or a failed payment. */
export function SubscriptionStatusBanner({
  subscription,
  today,
  demo,
}: {
  subscription: SubscriptionView;
  today: string;
  demo: boolean;
}) {
  if (subscription.status === "past_due") {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#f5c2c2] border-l-[3px] border-l-[#b42318] bg-surface px-4 py-3.5"
      >
        <div className="flex min-w-0 flex-col gap-1">
          <strong className="text-sm text-ink">No hemos podido cobrar tu suscripción</strong>
          <span className="text-sm text-muted">
            Actualiza el método de pago para no perder el acceso a Trimestra.
          </span>
        </div>
        <BillingPortalButton
          demo={demo}
          variant="danger"
          title="El método de pago no se actualizará"
          message="En la demo no se conecta con la pasarela de pagos. Crea tu cuenta en la versión alojada para gestionar cobros de verdad."
        >
          Actualizar pago
        </BillingPortalButton>
      </div>
    );
  }

  if (subscription.status === "trial") {
    const days = daysUntil(today, subscription.trialEndsAt);
    return (
      <div className="rounded border border-border bg-surface-muted px-4 py-3.5 text-sm text-ink">
        Estás en periodo de prueba. Quedan{" "}
        <strong>
          {days} {days === 1 ? "día" : "días"}
        </strong>{" "}
        (hasta el {formatDate(subscription.trialEndsAt)}).{" "}
        {subscription.cancelAtPeriodEnd
          ? "Has cancelado la suscripción: no se cobrará nada."
          : "No se cobrará nada hasta entonces."}
      </div>
    );
  }

  return null;
}
