"use client";

import { adminSetPromoCodeEnabled } from "@/lib/actions/admin-billing";
import { ActionDialogButton } from "./admin-dialog";

export function PromoCodeToggle({ id, code, enabled }: { id: string; code: string; enabled: boolean }) {
  const verb = enabled ? "Desactivar" : "Activar";
  return (
    <ActionDialogButton
      label={verb}
      title={`${verb} ${code}`}
      confirmLabel={verb}
      action={() => adminSetPromoCodeEnabled(id, !enabled)}
    >
      <p className="m-0 whitespace-normal text-sm">
        {enabled
          ? "Nadie más podrá usarlo. Quien ya lo tiene conserva su descuento."
          : "Volverá a funcionar con los mismos límites y fechas."}
      </p>
    </ActionDialogButton>
  );
}
