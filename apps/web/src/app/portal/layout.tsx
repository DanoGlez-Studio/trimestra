import type { CSSProperties, ReactNode } from "react";
import { DemoBanner } from "@/components/app/demo-banner";
import { PORTAL_ACCENT } from "@/components/portal/theme";
import { isDemo } from "@/lib/mode";

export const metadata = { title: { default: "Portal del cliente", template: "%s · Portal" } };

/** Client-facing portal: own chrome (no app sidebar), violet accent, demo banner when needed. */
export default function PortalLayout({ children }: { children: ReactNode }) {
  const demo = isDemo();

  return (
    <div
      className="flex min-h-screen flex-col bg-bg text-ink"
      style={{ "--portal-accent": PORTAL_ACCENT } as CSSProperties}
    >
      {demo ? <DemoBanner /> : null}
      {children}
    </div>
  );
}
