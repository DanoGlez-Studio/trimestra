import { formatDate } from "@trimestra/core";
import { Chip, type ChipTone } from "@/components/ui/status-chip";
import { BillingPortalButton } from "./billing-portal-button";
import { AVAILABLE_PLANS, PLANS, cycleLabel } from "./plans";
import { daysUntil, subscriptionPriceLabel, type SubscriptionView } from "./subscription-view";

function statusChip(subscription: SubscriptionView, today: string): { label: string; tone: ChipTone } {
  if (subscription.status === "past_due") {
    return { label: "Pago fallido", tone: "danger" };
  }
  if (subscription.status === "trial") {
    const days = daysUntil(today, subscription.trialEndsAt);
    return { label: `Prueba · ${days} ${days === 1 ? "día" : "días"}`, tone: "info" };
  }
  if (subscription.status === "ended") return { label: "Sin acceso", tone: "danger" };
  if (subscription.cancelAtPeriodEnd) return { label: "Cancelada", tone: "neutral" };
  return { label: "Activo", tone: "ok" };
}

function renewCopy(subscription: SubscriptionView): string {
  if (subscription.status === "ended") {
    return "Hay un pago pendiente. Regularízalo para volver a guardar cambios.";
  }
  if (subscription.cancelAtPeriodEnd) {
    return `Cancelada: tienes acceso hasta el ${formatDate(subscription.periodEnd)} y no se renovará.`;
  }
  if (subscription.status === "past_due") {
    return `El acceso puede interrumpirse si no se regulariza el pago.`;
  }
  if (subscription.status === "trial") {
    return `La prueba termina el ${formatDate(subscription.trialEndsAt)}. Después se renovará automáticamente.`;
  }
  return `Se renueva automáticamente el ${formatDate(subscription.periodEnd)}.`;
}

/** Dark “current plan” card with usage bars and plan actions. */
export function SubscriptionPlanCard({
  subscription,
  today,
  demo,
}: {
  subscription: SubscriptionView;
  today: string;
  demo: boolean;
}) {
  const plan = PLANS[subscription.planId];
  const chip = statusChip(subscription, today);
  const { usage } = subscription;

  return (
    <section className="flex flex-col gap-3.5 rounded bg-chrome p-[22px] text-chrome-ink">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-[0.08em] text-brand">PLAN ACTUAL</span>
        <Chip tone={chip.tone}>{chip.label}</Chip>
      </div>
      <strong className="font-display text-[30px] font-bold">
        {plan.name} · {subscriptionPriceLabel(subscription.planId, subscription.cycle)}
      </strong>
      <span className="text-sm text-chrome-soft">{renewCopy(subscription)}</span>
      {subscription.discount ? (
        <span className="text-sm text-chrome-soft">Descuento: {subscription.discount}</span>
      ) : null}
      <span className="text-[13px] text-chrome-muted">
        Ciclo {cycleLabel(subscription.cycle)}
      </span>

      {usage ? (
        <>
          <UsageBar
            label="Usuarios"
            detail={`${usage.seatsUsed} de ${plan.seats}`}
            ratio={usage.seatsUsed / plan.seats}
            tone="bg-brand"
          />
          <UsageBar
            label="Documentos"
            detail={`${usage.storageUsedGb.toLocaleString("es-ES")} de ${usage.storageLimitGb} GB`}
            ratio={usage.storageUsedGb / usage.storageLimitGb}
            tone="bg-brand-blue"
          />
        </>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        {demo || AVAILABLE_PLANS.length > 1 ? (
          <BillingPortalButton
            demo={demo}
            variant="secondary"
            className="bg-white text-chrome border-0 font-semibold"
            title="El plan no se cambiará"
            message="En la demo no se gestionan planes ni cobros. Crea tu cuenta en la versión alojada para cambiar de plan."
          >
            Cambiar de plan
          </BillingPortalButton>
        ) : null}
        <BillingPortalButton
          demo={demo}
          variant="ghost"
          className="border border-chrome-border !text-chrome-ink"
          title="El ciclo de facturación no se cambiará"
          message="En la demo no se modifican ciclos de facturación. Crea tu cuenta en la versión alojada para pasar de mensual a anual o al revés."
        >
          Cambiar ciclo
        </BillingPortalButton>
        <BillingPortalButton
          demo={demo}
          variant="ghost"
          className="border border-chrome-border !text-chrome-ink"
          title="La suscripción no se cancelará"
          message="En la demo no se cancelan suscripciones. Crea tu cuenta en la versión alojada para gestionar la baja."
        >
          Cancelar suscripción
        </BillingPortalButton>
      </div>
    </section>
  );
}

function UsageBar({ label, detail, ratio, tone }: { label: string; detail: string; ratio: number; tone: string }) {
  return (
    <div className="flex flex-col gap-1.5 text-[13px]">
      <span className="flex justify-between">
        <span>{label}</span>
        <span>{detail}</span>
      </span>
      <span className="h-1.5 bg-chrome-border" aria-hidden="true">
        <span className={`block h-full ${tone}`} style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }} />
      </span>
    </div>
  );
}
