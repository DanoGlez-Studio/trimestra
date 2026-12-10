import { formatDate } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Chip, type ChipTone } from "@/components/ui/status-chip";
import {
  daysUntil,
  subscriptionPriceLabel,
  type DemoSubscription,
} from "./demo-subscription";
import { PLANS, cycleLabel } from "./plans";

function statusChip(subscription: DemoSubscription, today: string): { label: string; tone: ChipTone } {
  if (subscription.status === "past_due") {
    return { label: "Pago fallido", tone: "danger" };
  }
  if (subscription.status === "trial") {
    const days = daysUntil(today, subscription.trialEndsAt);
    return { label: `Prueba · ${days} ${days === 1 ? "día" : "días"}`, tone: "info" };
  }
  return { label: "Activo", tone: "ok" };
}

function renewCopy(subscription: DemoSubscription): string {
  if (subscription.status === "past_due") {
    return `El acceso puede interrumpirse si no se regulariza el pago antes del ${formatDate(subscription.periodEnd)}.`;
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
  subscription: DemoSubscription;
  today: string;
  demo: boolean;
}) {
  const plan = PLANS[subscription.planId];
  const chip = statusChip(subscription, today);
  const seatsPct = Math.min(100, Math.round((subscription.seatsUsed / plan.seats) * 100));
  const storagePct = Math.min(
    100,
    Math.round((subscription.storageUsedGb / subscription.storageLimitGb) * 100),
  );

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
      <span className="text-[13px] text-chrome-muted">
        Ciclo {cycleLabel(subscription.cycle)}
      </span>

      <div className="flex flex-col gap-1.5 text-[13px]">
        <span className="flex justify-between">
          <span>Usuarios</span>
          <span>
            {subscription.seatsUsed} de {plan.seats}
          </span>
        </span>
        <span className="h-1.5 bg-chrome-border" aria-hidden="true">
          <span className="block h-full bg-brand" style={{ width: `${seatsPct}%` }} />
        </span>
      </div>

      <div className="flex flex-col gap-1.5 text-[13px]">
        <span className="flex justify-between">
          <span>Documentos</span>
          <span>
            {subscription.storageUsedGb.toLocaleString("es-ES")} de {subscription.storageLimitGb} GB
          </span>
        </span>
        <span className="h-1.5 bg-chrome-border" aria-hidden="true">
          <span className="block h-full bg-brand-blue" style={{ width: `${storagePct}%` }} />
        </span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <DemoGuardButton
          demo={demo}
          variant="secondary"
          className="bg-white text-chrome border-0 font-semibold"
          title="El plan no se cambiará"
          message="En la demo no se gestionan planes ni cobros. Crea tu cuenta en la versión alojada para cambiar de plan."
        >
          Cambiar de plan
        </DemoGuardButton>
        <DemoGuardButton
          demo={demo}
          variant="ghost"
          className="border border-chrome-border text-chrome-ink"
          title="El ciclo de facturación no se cambiará"
          message="En la demo no se modifican ciclos de facturación. Crea tu cuenta en la versión alojada para pasar de mensual a anual o al revés."
        >
          Cambiar ciclo
        </DemoGuardButton>
        <DemoGuardButton
          demo={demo}
          variant="ghost"
          className="border border-chrome-border text-chrome-ink"
          title="La suscripción no se cancelará"
          message="En la demo no se cancelan suscripciones. Crea tu cuenta en la versión alojada para gestionar la baja."
        >
          Cancelar suscripción
        </DemoGuardButton>
      </div>
    </section>
  );
}
