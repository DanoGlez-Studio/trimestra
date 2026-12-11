import { formatInvoiceNumber } from "@trimestra/core";
import type { ReactNode } from "react";
import { Chip } from "@/components/ui/status-chip";
import { getBillingAccess } from "@/lib/billing/access";
import { getReminderSettings } from "@/lib/data/recurring";
import { RemindersForm } from "./reminders-form";

const SERIES = [
  {
    label: "Facturas",
    sample: formatInvoiceNumber(14, 2026),
    hint: "Formato NNNN-AA · reinicia cada año",
  },
  {
    label: "Rectificativas",
    sample: formatInvoiceNumber(6, 2026, "R"),
    hint: "Serie propia, obligatoria",
  },
  {
    label: "Presupuestos",
    sample: `P-${formatInvoiceNumber(8, 2026)}`,
    hint: "Prefijo P-",
  },
] as const;

/** Series and default payment methods. */
export async function InvoicesSection({ demo }: { demo: boolean }) {
  const [reminders, access] = await Promise.all([getReminderSettings(), getBillingAccess()]);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h2 className="m-0 text-xl font-semibold text-ink">Series y numeración</h2>
        <div className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-3">
          {SERIES.map((series) => (
            <div key={series.label} className="rounded border border-border p-3.5">
              <div className="text-[13px] text-muted">{series.label}</div>
              <div className="font-mono text-lg text-ink">{series.sample}</div>
              <div className="text-xs text-muted">{series.hint}</div>
            </div>
          ))}
        </div>
        <p className="m-0 text-[13px] text-muted">
          Las facturas emitidas no se pueden borrar ni renumerar: se anulan con una rectificativa.
        </p>
      </div>

      <RemindersForm initial={reminders} demo={demo} available={demo || access.hasPro} />

      {/* Not configurable yet, and the bank account is made up: only the demo shows it. */}
      {demo && (
        <div className="flex flex-col gap-3">
          <h2 className="m-0 text-xl font-semibold text-ink">Formas de pago</h2>
          <div className="flex flex-col gap-2.5">
            <PaymentRow
              title="Transferencia"
              detail="ES00 0000 0000 0000 0000 0000"
              status={<Chip tone="ok">Activa</Chip>}
            />
            <PaymentRow
              title="Tarjeta en el portal del cliente"
              detail="Conecta tu cuenta de la pasarela de pagos"
              status={<span className="text-[13px] font-semibold text-link">Conectar</span>}
            />
            <PaymentRow
              title="Bizum y efectivo"
              detail="Solo se registran a mano"
              status={<Chip tone="ok">Activa</Chip>}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function PaymentRow({
  title,
  detail,
  status,
}: {
  title: string;
  detail: string;
  status: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded border border-border p-3.5">
      <span>
        <strong className="text-ink">{title}</strong>
        <br />
        <span className="text-[13px] text-muted">{detail}</span>
      </span>
      {status}
    </div>
  );
}
