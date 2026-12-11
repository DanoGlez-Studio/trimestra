import { ButtonLink } from "@/components/ui/button";

/** Hosted edition and demo only: the details live in their own screen. */
export function PlanSection() {
  return (
    <div className="flex flex-col items-start gap-3">
      <h2 className="m-0 text-xl font-semibold text-ink">Plan y facturación</h2>
      <p className="m-0 text-sm text-muted">
        Consulta tu plan, cambia el método de pago, descarga las facturas o cancela la suscripción.
      </p>
      <ButtonLink href="/app/suscripcion" variant="secondary">
        Gestionar la suscripción
      </ButtonLink>
    </div>
  );
}
