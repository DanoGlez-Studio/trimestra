import { formatDate, formatEUR } from "@trimestra/core";
import { FLAT_RATE_END } from "./constants";
import type { SocialSecuritySummary } from "./summary";

/** Dark status card for the flat-rate (tarifa plana) period. */
export function FlatRateCard({ summary }: { summary: SocialSecuritySummary }) {
  const { flatRateActive, monthlyAmount, daysRemaining, monthsElapsed, monthsTotal, progressPercent } =
    summary;

  const headline = flatRateActive
    ? `${formatEUR(monthlyAmount)} al mes hasta el ${formatDate(FLAT_RATE_END)}`
    : `Tarifa plana finalizada el ${formatDate(FLAT_RATE_END)}`;

  const helper = flatRateActive
    ? `Llevas ${monthsElapsed} de ${monthsTotal} meses · quedan ${daysRemaining} ${daysRemaining === 1 ? "día" : "días"}. Te avisaremos 30 días antes de que termine para revisar tu tramo de cotización.`
    : "Revisa tu tramo de cotización con tu gestoría o en Importass.";

  return (
    <section
      aria-label="Tarifa plana"
      className="rise flex flex-col gap-2.5 rounded bg-chrome p-[18px] text-chrome-ink"
      style={{ animationDelay: "0s" }}
    >
      <span className="text-xs font-semibold tracking-[0.06em] text-brand">
        {flatRateActive ? "TARIFA PLANA ACTIVA" : "TARIFA PLANA FINALIZADA"}
      </span>
      <strong className="font-display text-2xl font-bold">{headline}</strong>
      <div className="h-2 bg-chrome-border" aria-hidden="true">
        <div className="h-full bg-brand" style={{ width: `${Math.min(100, progressPercent)}%` }} />
      </div>
      <span className="text-[13px] text-chrome-soft">{helper}</span>
    </section>
  );
}
