import { formatInvoiceNumber } from "@trimestra/core";
import type { ReactNode } from "react";
import { Chip } from "@/components/ui/status-chip";
import { Field, TextInput } from "./field";
import { SettingsActions } from "./settings-actions";

const ACCENTS = [
  { id: "action", className: "bg-action", label: "Azul" },
  { id: "brand", className: "bg-brand-deep", label: "Verde" },
  { id: "ink", className: "bg-ink", label: "Negro" },
  { id: "warn", className: "bg-[var(--chip-warn-fg)]", label: "Terracota" },
] as const;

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

/** Series, logo/accent template and default payment methods. */
export function InvoicesSection({ demo }: { demo: boolean }) {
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

      {/* Not saved anywhere yet, and the bank account is made up: only the demo shows it. */}
      {demo && (
        <>
          <div className="flex flex-col gap-4">
            <h2 className="m-0 text-xl font-semibold text-ink">Logo y plantilla de factura</h2>
            <div className="flex flex-wrap items-center gap-5">
              <label className="flex h-[72px] w-[180px] cursor-pointer flex-col items-center justify-center bg-surface-muted text-[13px] text-muted">
                <span>Tu logo</span>
                <span className="text-xs">PNG o SVG</span>
                <input type="file" name="logo" accept="image/png,image/svg+xml,image/jpeg" className="sr-only" />
              </label>
              <fieldset className="flex flex-col gap-1.5 border-0 p-0">
                <legend className="text-[13px] font-medium text-ink">Color de acento</legend>
                <div className="flex gap-2" role="radiogroup" aria-label="Color de acento">
                  {ACCENTS.map((accent, index) => (
                    <label
                      key={accent.id}
                      title={accent.label}
                      className="cursor-pointer rounded outline-offset-2 has-[:checked]:outline has-[:checked]:outline-2 has-[:checked]:outline-ink"
                    >
                      <input
                        type="radio"
                        name="accent"
                        value={accent.id}
                        defaultChecked={index === 0}
                        className="sr-only"
                      />
                      <span className={`block size-9 ${accent.className}`} aria-hidden="true" />
                      <span className="sr-only">{accent.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <Field label="Pie de factura">
              <TextInput
                name="footer"
                defaultValue="Gracias por tu confianza. Inscrito en el RETA."
              />
            </Field>
          </div>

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

          <SettingsActions demo={demo} />
        </>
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
