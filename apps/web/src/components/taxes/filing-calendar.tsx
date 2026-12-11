import {
  filingDeadline,
  formatDate,
  type IndirectTax,
  type Quarter,
} from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card, CardHeader } from "@/components/ui/card";
import { Chip, type ChipTone } from "@/components/ui/status-chip";

const QUARTERS: readonly Quarter[] = [1, 2, 3, 4];
const LIST = new Intl.ListFormat("es");

export function FilingCalendar({
  year,
  incomeModel,
  indirectModels,
  indirectTax,
  today,
  selectedQuarter,
  demo,
}: {
  year: number;
  incomeModel: string;
  /** Indirect tax returns of a quarter: two if it mixes IVA and IGIC. */
  indirectModels: (quarter: Quarter) => string[];
  indirectTax: IndirectTax;
  today: string;
  selectedQuarter: Quarter;
  demo: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card>
        <CardHeader title={`Calendario fiscal ${year}`} />
        <ul className="m-0 list-none p-0">
          {QUARTERS.map((quarter) => {
            const deadline = filingDeadline({ year, quarter });
            const past = deadline < today;
            const tone: ChipTone = past ? "ok" : "info";
            const label = past ? "Pasado" : "Próximo";

            return (
              <li
                key={quarter}
                className={`grid grid-cols-[110px_minmax(0,1fr)_auto] items-center gap-3 border-t border-border px-[18px] py-3 text-sm ${
                  quarter === selectedQuarter ? "bg-surface-muted/60" : ""
                }`}
              >
                <span className="font-mono text-[13px]">{formatDate(deadline)}</span>
                <span>
                  Modelos {LIST.format([incomeModel, ...indirectModels(quarter)])} · T{quarter}
                </span>
                <Chip tone={tone}>{label}</Chip>
              </li>
            );
          })}
        </ul>
      </Card>

      <section className="flex flex-col gap-3 rounded bg-chrome p-[18px] text-chrome-ink">
        <h2 className="m-0 text-[17px] font-semibold">¿Ya lo has presentado?</h2>
        <p className="m-0 text-sm leading-relaxed text-chrome-soft">
          Trimestra calcula una estimación; la presentación se hace en la sede de la Agencia
          Tributaria o de la Agencia Tributaria Canaria, o la hace tu gestoría. Después, márcalo
          aquí con el justificante.
        </p>
        <div className="border border-dashed border-chrome-border px-3.5 py-3.5 text-center text-[13px] text-chrome-soft">
          Arrastra el justificante (PDF)
        </div>
        <DemoGuardButton
          demo={demo}
          variant="primary"
          className="border-0 bg-brand font-semibold text-chrome"
          title="No se marcará como presentado"
          message="En la demo no se guardan presentaciones ni justificantes. Crea tu cuenta para llevar el control de tus modelos trimestrales."
        >
          Marcar T{selectedQuarter} como presentado
        </DemoGuardButton>
        <span className="text-xs text-chrome-muted">
          Las cifras son orientativas y no sustituyen el asesoramiento de un profesional. Trimestra
          solo estima y nunca presenta declaraciones.
        </span>
        <span className="text-xs text-chrome-muted">
          Impuesto indirecto de referencia: {indirectTax}.
        </span>
      </section>
    </div>
  );
}
