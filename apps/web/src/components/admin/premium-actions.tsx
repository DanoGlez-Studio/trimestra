"use client";

import { useState } from "react";
import { adminGrantPremium, adminRevokePremium } from "@/lib/actions/admin-premium";
import { ActionDialogButton } from "./admin-dialog";
import { InputField } from "./fields";

/** Give, change or take away somebody's premium access. */
export function PremiumActions({
  userId,
  lastDay,
  active,
  blocked,
  today,
}: {
  userId: string;
  /** ISO date of the current end; null without one. */
  lastDay: string | null;
  active: boolean;
  /** Their subscription would keep charging them, so it must be cancelled first. */
  blocked: boolean;
  today: string;
}) {
  const [done, setDone] = useState("");
  const [limited, setLimited] = useState(active && lastDay !== null);
  const [day, setDay] = useState((active && lastDay) || "");

  return (
    <div className="flex flex-col gap-3 px-[18px] pb-[18px]">
      {blocked && (
        <p className="m-0 text-sm text-muted">
          Tiene una suscripción en marcha y se le seguiría cobrando. Dale de baja antes de darle acceso premium.
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        {!blocked && (
          <ActionDialogButton
            label={active ? "Cambiar duración" : "Dar acceso premium"}
            title={active ? "Cambiar duración" : "Dar acceso premium"}
            confirmLabel={active ? "Guardar" : "Dar acceso"}
            action={() => adminGrantPremium(userId, limited ? day : null)}
            onDone={() => setDone(active ? "Duración cambiada." : "Acceso premium activado.")}
          >
            <p className="m-0 text-sm">
              Tendrá todo incluido sin pagar ni poner una tarjeta. No le avisamos: díselo tú.
            </p>
            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-2 p-0 text-[13px] font-medium">Duración</legend>
              {(
                [
                  [false, "Sin fecha de fin"],
                  [true, "Hasta un día concreto"],
                ] as const
              ).map(([value, label]) => (
                <label key={label} className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input type="radio" name="duration" checked={limited === value} onChange={() => setLimited(value)} />
                  {label}
                </label>
              ))}
            </fieldset>
            {limited && (
              <InputField
                label="Último día con acceso"
                type="date"
                min={today}
                value={day}
                hint="Después podrá consultar y descargar sus datos, pero necesitará un plan para guardar cambios."
                onChange={(e) => setDay(e.target.value)}
              />
            )}
          </ActionDialogButton>
        )}
        {active && (
          <ActionDialogButton
            label="Quitar acceso premium"
            title="Quitar acceso premium"
            variant="danger"
            confirmVariant="danger"
            confirmLabel="Quitar acceso"
            action={() => adminRevokePremium(userId)}
            onDone={() => setDone("Acceso premium quitado.")}
          >
            <p className="m-0 text-sm">
              Si no tiene una suscripción, pierde en este momento el acceso para guardar cambios. Sus datos no se borran y
              podrá consultarlos y descargarlos.
            </p>
          </ActionDialogButton>
        )}
      </div>
      <p role="status" className="m-0 text-sm text-success empty:hidden">
        {done}
      </p>
    </div>
  );
}
