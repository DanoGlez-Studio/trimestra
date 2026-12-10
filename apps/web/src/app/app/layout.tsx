import { Suspense } from "react";
import { DemoBanner } from "@/components/app/demo-banner";
import { Sidebar } from "@/components/app/sidebar";
import { getExpenses, getInvoices, getProfile } from "@/lib/data";
import { REGIONS } from "@trimestra/core";
import { isDemo } from "@/lib/mode";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [profile, invoices, expenses] = await Promise.all([getProfile(), getInvoices(), getExpenses()]);
  const overdue = invoices.filter((i) => i.displayStatus === "overdue").length;
  const missing = expenses.filter((e) => e.missingReceipt).length;
  const demo = isDemo();

  return (
    <div className="flex min-h-screen">
      {/* usePathname() is request data on dynamic routes, so the sidebar streams in. */}
      <Suspense fallback={<div className="w-60 shrink-0 bg-chrome max-lg:hidden" aria-hidden="true" />}>
      <Sidebar
        demo={demo}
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
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        {demo && <DemoBanner />}
        {children}
      </div>
    </div>
  );
}
