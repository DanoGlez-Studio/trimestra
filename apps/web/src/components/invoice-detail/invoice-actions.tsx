import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";

/** Header actions for the invoice detail screen. */
export function InvoiceActions({ demo }: { demo: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary">
        Descargar PDF
      </Button>
      <DemoGuardButton
        demo={demo}
        variant="secondary"
        title="La factura no se duplicará"
        message="En la demo no se guardan cambios. Crea tu cuenta para duplicar facturas y seguir trabajando con tus datos."
      >
        Duplicar
      </DemoGuardButton>
      <DemoGuardButton
        demo={demo}
        variant="secondary"
        title="No se creará la rectificativa"
        message="En la demo no se guardan cambios. Crea tu cuenta para emitir facturas rectificativas."
      >
        Crear rectificativa
      </DemoGuardButton>
      <DemoGuardButton
        demo={demo}
        variant="primary"
        title="Este email no se enviará"
        message="En la demo no se envían correos. Crea tu cuenta para mandar facturas a tus clientes."
      >
        Enviar por email
      </DemoGuardButton>
    </div>
  );
}
