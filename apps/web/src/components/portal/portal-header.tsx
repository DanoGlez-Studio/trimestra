import Link from "next/link";
import { signOutPortal } from "@/lib/actions/portal";
import { PortalLogo } from "./portal-logo";

/** Top bar shared by portal screens (no app sidebar). */
export function PortalHeader({
  brandName,
  logo,
  clientName,
  backHref,
  backLabel = "← Mis documentos",
}: {
  brandName?: string;
  logo?: string | null;
  clientName?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1040px] flex-wrap items-center gap-4 px-6 py-4 max-sm:px-4">
        <PortalLogo name={brandName} logo={logo} className="h-11 max-w-[180px]" />
        <span className="flex-1" />
        {clientName ? <span className="text-sm text-muted">{clientName}</span> : null}
        {backHref ? (
          <Link href={backHref} className="text-sm font-semibold text-[var(--portal-accent)] no-underline hover:underline">
            {backLabel}
          </Link>
        ) : (
          <form action={signOutPortal}>
            <button
              type="submit"
              className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-[var(--portal-accent)] hover:underline"
            >
              Salir
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
