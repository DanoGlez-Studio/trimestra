import { formatEUR, type IndirectTax, type QuarterSummary } from "@trimestra/core";
import { StatCard } from "@/components/ui/card";

export function TaxSummaryTiles({
  summary,
  irpfWithheld,
  indirectTax,
}: {
  summary: QuarterSummary;
  irpfWithheld: number;
  indirectTax: IndirectTax;
}) {
  const tiles = [
    { label: "Ingresos", value: formatEUR(summary.income), delay: "0s" },
    { label: "Gastos deducibles", value: formatEUR(summary.deductibleExpenses), delay: "0.04s" },
    { label: "Rendimiento neto", value: formatEUR(summary.netIncome), delay: "0.08s" },
    {
      label: `${indirectTax} repercutido`,
      value: formatEUR(summary.outputTax),
      delay: "0.12s",
    },
    {
      label: `${indirectTax} soportado`,
      value: formatEUR(summary.inputTax),
      delay: "0.16s",
    },
    {
      label: "IRPF retenido por clientes",
      value: formatEUR(irpfWithheld),
      delay: "0.2s",
    },
  ];

  return (
    <section
      aria-label="Resumen del trimestre"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {tiles.map((tile) => (
        <StatCard
          key={tile.label}
          label={tile.label}
          value={tile.value}
          style={{ animationDelay: tile.delay }}
        />
      ))}
    </section>
  );
}
