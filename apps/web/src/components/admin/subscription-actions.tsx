"use client";

import { addDays, formatDate } from "@trimestra/core";
import { useState } from "react";
import {
  adminApplyDiscount,
  adminCancelSubscription,
  adminExtendTrial,
  adminRemoveDiscount,
  adminResumeSubscription,
} from "@/lib/actions/admin-billing";
import { ActionDialogButton } from "./admin-dialog";
import { DiscountFields, EMPTY_DISCOUNT, toDiscountInput, type DiscountForm } from "./discount-fields";
import { InputField } from "./fields";

const NOW_HINT =
  "Pierde en este momento el acceso para guardar cambios. No se devuelve dinero: los reembolsos se hacen en Stripe.";

export interface ManagedSubscription {
  userId: string;
  trialing: boolean;
  /** ISO dates. */
  trialEndsAt: string;
  periodEnd: string;
  cancelAtPeriodEnd: boolean;
  discount: string | null;
}

/** Everything an administrator can do with somebody's subscription. */
export function SubscriptionActions({ subscription }: { subscription: ManagedSubscription }) {
  const { userId, trialing, trialEndsAt, periodEnd, cancelAtPeriodEnd, discount } = subscription;
  const [done, setDone] = useState("");
  const [form, setForm] = useState<DiscountForm>(EMPTY_DISCOUNT);
  const [trialDay, setTrialDay] = useState("");
  const [when, setWhen] = useState<"period_end" | "now">("period_end");

  return (
    <div className="flex flex-col gap-3 px-[18px] pb-[18px]">
      <div className="flex flex-wrap gap-2.5">
        <ActionDialogButton
          label={discount ? "Cambiar descuento" : "Aplicar descuento"}
          title={discount ? "Cambiar descuento" : "Aplicar descuento"}
          confirmLabel="Aplicar"
          action={() => adminApplyDiscount(userId, toDiscountInput(form))}
          onDone={() => {
            setForm(EMPTY_DISCOUNT);
            setDone("Descuento aplicado.");
          }}
        >
          {(errors) => (
            <>
              {discount && <p className="m-0 text-sm text-muted">Sustituye al que tiene ahora: {discount}.</p>}
              <DiscountFields form={form} errors={errors} onChange={(changes) => setForm({ ...form, ...changes })} />
            </>
          )}
        </ActionDialogButton>

        {discount && (
          <ActionDialogButton
            label="Quitar descuento"
            title="Quitar descuento"
            confirmLabel="Quitar"
            action={() => adminRemoveDiscount(userId)}
            onDone={() => setDone("Descuento quitado.")}
          >
            <p className="m-0 text-sm">Los próximos cobros serán al precio normal de su plan.</p>
          </ActionDialogButton>
        )}

        {trialing && (
          <ActionDialogButton
            label="Ampliar la prueba"
            title="Ampliar la prueba"
            confirmLabel="Ampliar"
            action={() => adminExtendTrial(userId, trialDay)}
            onDone={() => setDone("Prueba ampliada.")}
          >
            <InputField
              label="Último día de prueba"
              type="date"
              min={addDays(trialEndsAt, 1)}
              value={trialDay}
              hint={`Ahora termina el ${formatDate(trialEndsAt)}. El primer cobro se retrasa hasta después del día que elijas.`}
              onChange={(e) => setTrialDay(e.target.value)}
            />
          </ActionDialogButton>
        )}

        {cancelAtPeriodEnd ? (
          <>
            <ActionDialogButton
              label="Anular la baja"
              title="Anular la baja"
              confirmLabel="Anular la baja"
              action={() => adminResumeSubscription(userId)}
              onDone={() => setDone("Baja anulada: la suscripción se renovará.")}
            >
              <p className="m-0 text-sm">
                La suscripción volverá a renovarse y se le cobrará a partir del {formatDate(periodEnd)}. Hazlo solo si te
                lo ha pedido.
              </p>
            </ActionDialogButton>
            <ActionDialogButton
              label="Dar de baja ahora"
              title="Dar de baja ahora"
              variant="danger"
              confirmVariant="danger"
              confirmLabel="Dar de baja ahora"
              action={() => adminCancelSubscription(userId, "now")}
              onDone={() => setDone("Suscripción cancelada.")}
            >
              <p className="m-0 text-sm">{NOW_HINT}</p>
            </ActionDialogButton>
          </>
        ) : (
          <ActionDialogButton
            label="Dar de baja"
            title="Dar de baja"
            variant="danger"
            confirmVariant="danger"
            confirmLabel="Dar de baja"
            action={() => adminCancelSubscription(userId, when)}
            onDone={() => setDone(when === "now" ? "Suscripción cancelada." : "Baja programada.")}
          >
            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="sr-only">Cuándo</legend>
              {(
                [
                  [
                    "period_end",
                    trialing ? "Al terminar la prueba" : "Al terminar lo que ya ha pagado",
                    `Mantiene el acceso hasta el ${formatDate(periodEnd)} y no se le cobra más.`,
                  ],
                  ["now", "Ahora mismo", NOW_HINT],
                ] as const
              ).map(([value, label, hint]) => (
                <label key={value} className="flex cursor-pointer items-start gap-2.5 text-sm">
                  <input
                    type="radio"
                    name="when"
                    className="mt-1"
                    checked={when === value}
                    onChange={() => setWhen(value)}
                  />
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="block text-[13px] text-muted">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </ActionDialogButton>
        )}
      </div>
      <p role="status" className="m-0 text-sm text-success empty:hidden">
        {done}
      </p>
    </div>
  );
}
