import { INCOME_TAX_MODEL, type Quarter, REGIONS } from "@trimestra/core";
import { Suspense } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PageHeader } from "@/components/app/page-header";
import { FilingCalendar } from "@/components/taxes/filing-calendar";
import { ModelEstimateCards } from "@/components/taxes/model-cards";
import { getAvailableYears, parseTaxFilters } from "@/components/taxes/params";
import { QuarterNav } from "@/components/taxes/quarter-nav";
import { TaxSummaryTiles } from "@/components/taxes/tax-summary";
import { ListSkeleton } from "@/components/ui/states";
import { getExpenses, getInvoices, getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";
import { estimateQuarter, taxableInvoices } from "@/lib/taxes";

export const metadata = { title: "Impuestos y trimestres" };

interface TaxesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Year and quarter live in the URL, so the content is rendered per request inside Suspense. */
export default function TaxesPage({ searchParams }: TaxesPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Impuestos y trimestres" shortTitle="Impuestos" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando impuestos" />
          </main>
        </>
      }
    >
      <TaxesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TaxesContent({ searchParams }: TaxesPageProps) {
  const [profile, invoices, expenses, resolvedParams] = await Promise.all([
    getProfile(),
    getInvoices(),
    getExpenses(),
    searchParams,
  ]);
  const today = getToday();
  const demo = isDemo();
  const filters = parseTaxFilters(resolvedParams, today);
  const ref = { year: filters.year, quarter: filters.quarter };
  const region = REGIONS[profile.region];

  const activeInvoices = taxableInvoices(invoices);
  const { summary, indirectTaxes, irpfWithheld, deadline } = estimateQuarter(ref, invoices, expenses, profile.region);
  const modelsOf = (quarter: Quarter) =>
    estimateQuarter({ year: filters.year, quarter }, invoices, expenses, profile.region).indirectTaxes.map((t) => t.model);
  const years = getAvailableYears(
    [...activeInvoices.map((inv) => inv.date), ...expenses.map((e) => e.date)],
    today,
  );

  return (
    <>
      <PageHeader
        title="Impuestos y trimestres"
        shortTitle="Impuestos"
        subtitle={`Región fiscal: ${region.label}`}
        actions={
          <DemoGuardButton
            demo={demo}
            variant="secondary"
            title="No se exportará el ZIP"
            message="En la demo no se genera el paquete para la gestoría. Crea tu cuenta para exportar PDF y CSV del trimestre."
          >
            Exportar para la gestoría (ZIP)
          </DemoGuardButton>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Suspense fallback={<div className="h-[120px]" aria-hidden="true" />}>
          <QuarterNav years={years} today={today} />
        </Suspense>

        <TaxSummaryTiles
          summary={summary}
          irpfWithheld={irpfWithheld}
          indirectTaxes={indirectTaxes}
        />

        <ModelEstimateCards
          summary={summary}
          irpfWithheld={irpfWithheld}
          deadline={deadline}
          today={today}
          indirectTaxes={indirectTaxes}
          demo={demo}
        />

        <FilingCalendar
          year={filters.year}
          incomeModel={INCOME_TAX_MODEL}
          indirectModels={modelsOf}
          indirectTax={region.tax}
          today={today}
          selectedQuarter={filters.quarter}
          demo={demo}
        />
      </main>
    </>
  );
}
