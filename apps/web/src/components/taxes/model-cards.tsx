import {
  formatDate,
  formatEUR,
  INCOME_TAX_MODEL,
  INCOME_TAX_PREPAYMENT_PERCENT,
  percentOf,
  REGIONS,
  type IndirectTaxEstimate,
  type QuarterSummary,
} from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/status-chip";

export function ModelEstimateCards({
  summary,
  irpfWithheld,
  deadline,
  today,
  indirectTaxes,
  demo,
}: {
  summary: QuarterSummary;
  irpfWithheld: number;
  deadline: string;
  today: string;
  /** One per tax: two when the quarter mixes IVA and IGIC. */
  indirectTaxes: IndirectTaxEstimate[];
  demo: boolean;
}) {
  const filed = deadline < today;
  const statusChip = filed ? (
    <Chip tone="ok">Presentado</Chip>
  ) : (
    <Chip tone="warn">Pendiente</Chip>
  );
  const deadlineLabel = `Plazo: hasta el ${formatDate(deadline)}`;
  const mixed = indirectTaxes.length > 1;
  const twentyPercent = percentOf(Math.max(0, summary.netIncome), INCOME_TAX_PREPAYMENT_PERCENT);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="flex flex-col gap-2 p-[18px] text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-[17px] font-semibold">
            Modelo {INCOME_TAX_MODEL} · pago fraccionado IRPF
          </h2>
          {statusChip}
        </div>
        <Row label="Rendimiento neto del trimestre" value={formatEUR(summary.netIncome)} />
        <Row
          label={`${INCOME_TAX_PREPAYMENT_PERCENT} % del rendimiento`}
          value={formatEUR(twentyPercent)}
        />
        <Row label="Retenciones de clientes" value={formatEUR(-irpfWithheld)} />
        <div className="flex justify-between border-t border-ink pt-2 text-base font-bold">
          <span>Resultado estimado</span>
          <span>{formatEUR(summary.incomeTaxPrepayment)}</span>
        </div>
        <span className="text-xs text-muted">{deadlineLabel}</span>
        <DemoGuardButton
          demo={demo}
          variant="secondary"
          className="mt-2 self-start"
          title="No se marcará como presentado"
          message="En la demo no se guardan presentaciones. Crea tu cuenta para marcar modelos como presentados y adjuntar el justificante."
        >
          Marcar como presentado
        </DemoGuardButton>
      </Card>

      {indirectTaxes.map(({ region, tax, model, outputTax, inputTax, result }, index) => (
        <Card key={region} className="flex flex-col gap-2 p-[18px] text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[17px] font-semibold">
              Modelo {model} · {tax} trimestral
            </h2>
            {statusChip}
          </div>
          <Row
            label={`${tax} repercutido (en tus facturas)`}
            value={formatEUR(outputTax)}
          />
          <Row
            label={`${tax} soportado (en tus gastos)`}
            value={formatEUR(-inputTax)}
          />
          <div className="flex justify-between border-t border-ink pt-2 text-base font-bold">
            <span>Resultado estimado</span>
            <span>{formatEUR(result)}</span>
          </div>
          <span className="text-xs text-muted">
            {deadlineLabel}
            {tax === "IGIC" && !mixed
              ? " · en península se mostraría el modelo 303 (IVA)"
              : ` · región fiscal: ${REGIONS[region].label}`}
          </span>
          {mixed && (
            <p className="m-0 rounded bg-surface-muted px-3 py-2 text-[13px] text-ink">
              {index === 0
                ? `Este trimestre tiene facturas con IVA y con IGIC. Contamos aquí todos tus gastos, porque ${tax} es el impuesto de tu región actual. Si alguno lleva el otro impuesto, revísalo con tu gestoría.`
                : `Aquí solo están las facturas con ${tax}. Tus gastos del trimestre cuentan en el modelo ${indirectTaxes[0].model}.`}
            </p>
          )}
          <DemoGuardButton
            demo={demo}
            variant="secondary"
            className="mt-2 self-start"
            title="No se marcará como presentado"
            message="En la demo no se guardan presentaciones. Crea tu cuenta para marcar modelos como presentados y adjuntar el justificante."
          >
            Marcar como presentado
          </DemoGuardButton>
        </Card>
      ))}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}
