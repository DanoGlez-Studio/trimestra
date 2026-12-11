import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { RecurringTable } from "@/components/recurring-invoices/recurring-table";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { getBillingAccess } from "@/lib/billing/access";
import { getRecurringInvoices } from "@/lib/data/recurring";

export const metadata = { title: "Facturas recurrentes" };

export default function RecurringInvoicesPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Facturas recurrentes" shortTitle="Recurrentes" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={4} label="Cargando facturas recurrentes" />
          </main>
        </>
      }
    >
      <RecurringContent />
    </Suspense>
  );
}

async function RecurringContent() {
  const [items, access] = await Promise.all([getRecurringInvoices(), getBillingAccess()]);
  const active = items.filter((item) => item.active).length;
  return (
    <>
      <PageHeader title="Facturas recurrentes" shortTitle="Recurrentes" subtitle={`${active} ${active === 1 ? "activa" : "activas"}`} />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Link href="/app/facturas" className="w-fit text-sm text-muted no-underline hover:text-ink">
          ← Facturas
        </Link>
        {!access.hasPro && items.length === 0 ? (
          <EmptyState
            title="Facturas que se crean solas"
            hint="Con el plan Pro, Trimestra repite tus facturas cada mes, trimestre o año y puede enviárselas a tu cliente."
          />
        ) : (
          <>
            {!access.hasPro ? (
              <p className="m-0 text-sm text-muted">Tu plan ya no incluye las facturas recurrentes: están en pausa hasta que vuelvas a Pro.</p>
            ) : null}
            <RecurringTable items={items} />
          </>
        )}
      </main>
    </>
  );
}
