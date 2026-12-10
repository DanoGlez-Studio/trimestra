import Link from "next/link";
import { PortalLogo } from "./portal-logo";

/** Top bar shared by portal screens (no app sidebar). */
export function PortalHeader({
  brandName,
  clientName,
  backHref,
  backLabel = "← Mis documentos",
}: {
  brandName?: string;
  clientName?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1040px] flex-wrap items-center gap-4 px-6 py-4 max-sm:px-4">
        <PortalLogo className="h-11 w-[140px]" />
        {brandName ? <span className="sr-only">{brandName}</span> : null}
        <span className="flex-1" />
        {clientName ? <span className="text-sm text-muted">{clientName}</span> : null}
        {backHref ? (
          <Link href={backHref} className="text-sm font-semibold text-[var(--portal-accent)] no-underline hover:underline">
            {backLabel}
          </Link>
        ) : (
          <Link href="/portal" className="text-sm font-semibold text-[var(--portal-accent)] no-underline hover:underline">
            Salir
          </Link>
        )}
      </div>
    </header>
  );
}
