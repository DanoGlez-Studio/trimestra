import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import type { Profile } from "@/lib/data";

const FIELD =
  "rounded border border-border-strong bg-surface px-[11px] py-[11px] text-sm font-normal text-ink outline-none focus:border-action";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-medium text-ink";

/** Billing details + secure-payment CTA. Never collects card numbers in Trimestra. */
export function CheckoutBillingForm({ profile, demo }: { profile: Profile; demo: boolean }) {
  return (
    <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-[18px]">
      <h1 className="m-0 font-display text-[34px] font-bold text-ink">Completa tu suscripción</h1>

      <Card className="flex flex-col gap-3.5 p-[22px]">
        <h2 className="m-0 text-base font-semibold text-ink">Datos de facturación</h2>
        <div className="grid grid-cols-2 gap-3.5 max-sm:grid-cols-1">
          <label className={LABEL}>
            Nombre o razón social
            <input
              name="billingName"
              type="text"
              autoComplete="organization"
              defaultValue={profile.name}
              className={FIELD}
            />
          </label>
          <label className={LABEL}>
            NIF
            <input
              name="billingNif"
              type="text"
              autoComplete="off"
              defaultValue={profile.nif}
              className={FIELD}
            />
          </label>
          <label className={`${LABEL} col-span-full`}>
            Dirección
            <input
              name="billingAddress"
              type="text"
              autoComplete="street-address"
              defaultValue={profile.address}
              className={FIELD}
            />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-[22px]">
        <h2 className="m-0 text-base font-semibold text-ink">Método de pago</h2>
        <div className="rounded border border-dashed border-border-strong px-[18px] py-[18px] text-sm leading-relaxed text-muted">
          La tarjeta se introduce en la página segura del proveedor de pagos. Trimestra nunca ve ni
          guarda los datos de la tarjeta.
        </div>
        <DemoGuardButton
          demo={demo}
          variant="primary"
          className="w-full"
          title="El pago no se iniciará"
          message="En la demo no se conecta con la pasarela de pagos. Crea tu cuenta en la versión alojada para activar la prueba y suscribirte de verdad."
        >
          Continuar al pago seguro
        </DemoGuardButton>
      </Card>
    </div>
  );
}
