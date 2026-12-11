import { formatEUR } from "@trimestra/core";
import Link from "next/link";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PageHeader } from "@/components/app/page-header";
import { CategoriesPanel } from "@/components/recurring/categories-panel";
import { buildRecurringOverview } from "@/components/recurring/group";
import { SubscriptionsPanel } from "@/components/recurring/subscriptions-panel";
import { SuppliersPanel } from "@/components/recurring/suppliers-panel";
import { getExpenses, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Gastos recurrentes" };

export default async function RecurringExpensesPage() {
  const expenses = await getExpenses();
  const today = getToday();
  const demo = isDemo();
  const overview = buildRecurringOverview(expenses, today);

  const subCount = overview.subscriptions.length;
  const subtitle = `${subCount} ${subCount === 1 ? "suscripción" : "suscripciones"} · ${formatEUR(overview.monthlyTotal)} / mes`;

  return (
    <>
      <PageHeader
        title="Recurrentes, proveedores y categorías"
        shortTitle="Recurrentes"
        subtitle={subtitle}
        actions={
          <DemoGuardButton
            demo={demo}
            variant="primary"
            title="El recurrente no se guardará"
            message="En la demo no se guardan cambios. Crea tu cuenta para dar de alta suscripciones y controlar tus cargos."
          >
            Añadir recurrente
          </DemoGuardButton>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Link href="/app/gastos" className="w-fit text-sm text-muted no-underline hover:text-ink">
          ← Gastos
        </Link>

        <div className="flex flex-wrap items-start gap-6">
          <SubscriptionsPanel
            year={overview.year}
            subscriptions={overview.subscriptions}
            monthlyTotal={overview.monthlyTotal}
          />
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <SuppliersPanel suppliers={overview.suppliers} />
            <CategoriesPanel categories={overview.categories} demo={demo} />
          </div>
        </div>
      </main>
    </>
  );
}
