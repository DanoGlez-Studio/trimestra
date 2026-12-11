import type { CSSProperties, ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { DemoBanner } from "@/components/app/demo-banner";
import { PORTAL_ACCENT } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { isDemo } from "@/lib/mode";

export const metadata = { title: { default: "Portal del cliente", template: "%s · Portal" } };

/**
 * Client-facing portal: own chrome (no app sidebar), violet accent, always
 * light, demo banner when needed. It reads data per request, so it streams inside Suspense.
 */
export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-theme="light"
      className="flex min-h-screen flex-col bg-bg text-ink"
      style={{ "--portal-accent": PORTAL_ACCENT } as CSSProperties}
    >
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-3xl p-7">
            <ListSkeleton rows={4} label="Cargando" />
          </main>
        }
      >
        <PortalShell>{children}</PortalShell>
      </Suspense>
    </div>
  );
}

async function PortalShell({ children }: { children: ReactNode }) {
  await connection();
  return (
    <>
      {isDemo() ? <DemoBanner /> : null}
      {children}
    </>
  );
}
