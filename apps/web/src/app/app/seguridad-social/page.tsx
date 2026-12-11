import { formatEUR } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PageHeader } from "@/components/app/page-header";
import { ContributionTable } from "@/components/social-security/contribution-table";
import { SocialSecurityDocuments } from "@/components/social-security/documents";
import { FlatRateCard } from "@/components/social-security/flat-rate-card";
import { SocialSecurityStatTiles } from "@/components/social-security/stat-tiles";
import { summarizeSocialSecurity } from "@/components/social-security/summary";
import { getExpenses, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Seguridad Social" };

export default async function SocialSecurityPage() {
  const expenses = await getExpenses();
  const today = getToday();
  const demo = isDemo();
  const summary = summarizeSocialSecurity(expenses, today, demo);

  const subtitle = `${formatEUR(summary.monthlyAmount)}/mes · ${summary.rows.length} ${
    summary.rows.length === 1 ? "cuota" : "cuotas"
  }`;

  return (
    <>
      <PageHeader
        title="Seguridad Social"
        subtitle={subtitle}
        actions={
          <DemoGuardButton
            demo={demo}
            variant="primary"
            title="El justificante no se subirá"
            message="En la demo no se guardan archivos. Crea tu cuenta para subir recibos de la Seguridad Social y llevarlos al día."
          >
            Subir justificante
          </DemoGuardButton>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <section
          aria-label="Resumen de cotización"
          className={`grid grid-cols-1 gap-3 ${
            demo ? "lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]" : "sm:grid-cols-2"
          }`}
        >
          {demo && <FlatRateCard summary={summary} />}
          <SocialSecurityStatTiles summary={summary} />
        </section>
        <ContributionTable rows={summary.rows} />
        {demo && <SocialSecurityDocuments />}
      </main>
    </>
  );
}
