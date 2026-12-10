import { formatEUR } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";

/** Side panel: amount due and guarded pay action. */
export function PayPanel({
  due,
  invoiceNumber,
  demo,
}: {
  due: number;
  invoiceNumber: string;
  demo: boolean;
}) {
  if (due <= 0) {
    return (
      <Card className="flex flex-col gap-3.5 p-[22px]">
        <h2 className="font-display text-lg font-semibold">Factura pagada</h2>
        <p className="text-sm leading-relaxed text-muted">
          No queda importe pendiente en la factura {invoiceNumber}.
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3.5 p-[22px]">
      <h2 className="font-display text-lg font-semibold">Pagar {formatEUR(due)}</h2>
      <div className="rounded border border-dashed border-border-strong p-3.5 text-[13px] leading-relaxed text-muted">
        Aquí aparece el formulario seguro de la pasarela de pago que haya conectado el autónomo. Trimestra no ve ni
        guarda los datos de la tarjeta.
      </div>
      <DemoGuardButton
        demo={demo}
        variant="primary"
        className="min-h-12 w-full !border-0 !bg-[var(--portal-accent)] text-[15px] font-bold text-white"
        title="Este pago no se cobrará"
        message="En producción el pago pasa por la pasarela que conecte el autónomo. Trimestra nunca ve ni guarda los datos de la tarjeta."
      >
        Pagar {formatEUR(due)}
      </DemoGuardButton>
    </Card>
  );
}
