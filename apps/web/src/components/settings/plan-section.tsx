import { DemoGuardButton } from "@/components/app/demo-guard";
import { Chip } from "@/components/ui/status-chip";
import type { Mode } from "@/lib/mode";

/** Hosted subscription summary; shown in demo as a preview of the hosted edition. */
export function PlanSection({ mode, demo }: { mode: Mode; demo: boolean }) {
  const meaningful = mode === "hosted";

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-xl font-semibold text-ink">Plan y facturación</h2>
      <div className="flex flex-wrap items-center gap-3 rounded border border-border p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[13px] text-muted">Plan actual</span>
          <strong className="font-display text-lg text-ink">Trimestra Pro</strong>
          <span className="text-[13px] text-muted">
            {meaningful
              ? "Facturación mensual · renovación el día 1"
              : "Solo tiene sentido en la versión alojada. En self-hosted esta sección no aparece."}
          </span>
        </div>
        <Chip tone={meaningful ? "ok" : "neutral"}>{meaningful ? "Activo" : "Vista previa"}</Chip>
      </div>
      <p className="m-0 text-sm text-muted">
        Solo aparece en la versión alojada. En self-hosted esta sección no existe.
      </p>
      <DemoGuardButton
        demo={demo}
        variant="ghost"
        className="self-start px-0"
        title="La suscripción no se modificará"
        message="En la demo no se gestionan pagos ni planes. Crea tu cuenta en la versión alojada para suscribirte."
      >
        Gestionar la suscripción →
      </DemoGuardButton>
    </div>
  );
}
