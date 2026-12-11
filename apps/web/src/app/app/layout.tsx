import type { Viewport } from "next";
import { Suspense } from "react";
import { NoPlanBanner } from "@/components/billing/no-plan-banner";
import { CompactDemoBanner, DemoBanner } from "@/components/app/demo-banner";
import { MobileNav, TabletNav } from "@/components/app/mobile-nav";
import type { NavBadges } from "@/components/app/nav";
import { Sidebar } from "@/components/app/sidebar";
import { ListSkeleton } from "@/components/ui/states";
import { isAdmin } from "@/lib/admin/access";
import { getBillingAccess } from "@/lib/billing/access";
import { getExpenses, getInvoices, getProfile } from "@/lib/data";
import { REGIONS } from "@trimestra/core";
import { isDemo } from "@/lib/mode";
import { ROLE_LABEL } from "@/lib/members/invitations";
import { getCurrentWorkspace, getMemberships } from "@/lib/workspace";

/** Draws under the iPhone home indicator; the navigation adds the safe-area padding. */
export const viewport: Viewport = { viewportFit: "cover" };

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
  const [profile, invoices, expenses, billing, admin, current] = await Promise.all([
    getProfile(),
    getInvoices(),
    getExpenses(),
    getBillingAccess(),
    isAdmin(),
    getCurrentWorkspace(),
  ]);
  const memberships = current.userId ? await getMemberships(current.userId) : [];
  const overdue = invoices.filter((i) => i.displayStatus === "overdue").length;
  const missing = expenses.filter((e) => e.missingReceipt).length;
  const demo = isDemo();

  const user = {
    name: profile.name,
    initials: profile.initials,
    subtitle: `${ROLE_LABEL[current.role === "viewer" && current.demo ? "owner" : current.role]} · ${REGIONS[profile.region].label}`,
    workspaces: memberships
      .filter((m) => m.usable)
      .map((m) => ({ id: m.workspaceId, name: m.name, current: m.workspaceId === current.workspaceId })),
  };
  const badges: NavBadges = {
    "/app/facturas": overdue
      ? { count: overdue, tone: "danger", label: overdue === 1 ? "1 vencida" : `${overdue} vencidas` }
      : undefined,
    "/app/gastos": missing
      ? { count: missing, tone: "warning", label: `${missing} sin justificante` }
      : undefined,
  };

  return (
    // `--app-top` is the height of what stays fixed above the header on small screens.
    <div
      className={`pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${
        demo ? "[--app-top:calc(44px+env(safe-area-inset-top))]" : "[--app-top:0px]"
      }`}
    >
      {demo && <CompactDemoBanner />}
      <div className="flex min-h-screen max-lg:min-h-[calc(100dvh-var(--app-top))]">
        <Sidebar demo={demo} admin={admin} user={user} badges={badges} />
        <TabletNav demo={demo} admin={admin} user={user} badges={badges} />
        <div className="flex min-w-0 flex-1 flex-col max-md:pb-[calc(64px+env(safe-area-inset-bottom))]">
          {demo && <DemoBanner />}
          {!billing.canWrite && <NoPlanBanner isNew={!billing.subscription?.stripeSubscriptionId} />}
          {children}
        </div>
      </div>
      <MobileNav demo={demo} admin={admin} user={user} badges={badges} />
    </div>
  );
}

function AppSkeleton() {
  return (
    <div className="flex min-h-screen">
      <div className="w-60 shrink-0 bg-chrome max-lg:hidden" aria-hidden="true" />
      <div className="w-24 shrink-0 bg-chrome max-md:hidden lg:hidden" aria-hidden="true" />
      <main className="flex-1 p-7">
        <ListSkeleton rows={6} label="Cargando" />
      </main>
      <div
        className="fixed inset-x-0 bottom-0 h-[calc(64px+env(safe-area-inset-bottom))] bg-chrome md:hidden"
        aria-hidden="true"
      />
    </div>
  );
}
