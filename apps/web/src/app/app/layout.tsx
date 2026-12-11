import { Suspense } from "react";
import { NoPlanBanner } from "@/components/billing/no-plan-banner";
import { DemoBanner } from "@/components/app/demo-banner";
import { Sidebar } from "@/components/app/sidebar";
import { ListSkeleton } from "@/components/ui/states";
import { isAdmin } from "@/lib/admin/access";
import { getBillingAccess } from "@/lib/billing/access";
import { getExpenses, getInvoices, getProfile } from "@/lib/data";
import { REGIONS } from "@trimestra/core";
import { isDemo } from "@/lib/mode";

/**
 * The app reads the session and the database on every request, so the whole
 * area streams inside one Suspense boundary; only this skeleton is static.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppSkeleton />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

async function AppShell({ children }: { children: React.ReactNode }) {
  const [profile, invoices, expenses, billing, admin] = await Promise.all([
    getProfile(),
    getInvoices(),
    getExpenses(),
    getBillingAccess(),
    isAdmin(),
  ]);
  const overdue = invoices.filter((i) => i.displayStatus === "overdue").length;
  const missing = expenses.filter((e) => e.missingReceipt).length;
  const demo = isDemo();

  return (
    <div className="flex min-h-screen">
      <Sidebar
        demo={demo}
        admin={admin}
        user={{
          name: profile.name,
          initials: profile.initials,
          subtitle: `Titular · ${REGIONS[profile.region].label}`,
        }}
        badges={{
          "/app/facturas": overdue ? { count: overdue, tone: "danger" } : undefined,
          "/app/gastos": missing ? { count: missing, tone: "warning" } : undefined,
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {demo && <DemoBanner />}
        {!billing.canWrite && <NoPlanBanner isNew={!billing.subscription?.stripeSubscriptionId} />}
        {children}
      </div>
    </div>
  );
}

function AppSkeleton() {
  return (
    <div className="flex min-h-screen">
      <div className="w-60 shrink-0 bg-chrome max-lg:hidden" aria-hidden="true" />
      <main className="flex-1 p-7">
        <ListSkeleton rows={6} label="Cargando" />
      </main>
    </div>
  );
}
