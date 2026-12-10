import { formatDate, formatEUR } from "@trimestra/core";
import { StatCard } from "@/components/ui/card";
import type { SocialSecuritySummary } from "./summary";

/** Yearly paid total and next charge tiles. */
export function SocialSecurityStatTiles({ summary }: { summary: SocialSecuritySummary }) {
  const { yearPaid, year, enrollmentDate, nextCharge, monthlyAmount } = summary;

  return (
    <>
      <StatCard
        label={`Pagado en ${year}`}
        value={formatEUR(yearPaid)}
        footer={enrollmentDate ? `Alta en RETA: ${formatDate(enrollmentDate)}` : undefined}
        style={{ animationDelay: "0.04s" }}
      />
      <StatCard
        label="Próximo cargo"
        value={nextCharge ? formatDate(nextCharge.date) : "—"}
        footer={nextCharge ? `${formatEUR(monthlyAmount)} · domiciliado` : "Sin cargos pendientes"}
        style={{ animationDelay: "0.08s" }}
      />
    </>
  );
}
