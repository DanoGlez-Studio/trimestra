import Link from "next/link";
import { Suspense } from "react";
import { LegalLinks } from "@/components/legal/legal-links";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-6 py-6 text-[13px] text-muted">
        <span>Trimestra · un proyecto de DanoGlez Studio</span>
        <span className="flex flex-wrap gap-4">
          <Suspense fallback={null}>
            <LegalLinks />
          </Suspense>
          <Link href="/precios" className="text-muted no-underline hover:text-ink">
            Precios
          </Link>
          <Link href="/instalar" className="text-muted no-underline hover:text-ink">
            Instalar
          </Link>
          <Link href="/agentes" className="text-muted no-underline hover:text-ink">
            Agentes de IA
          </Link>
          <Link href="/novedades" className="text-muted no-underline hover:text-ink">
            Novedades
          </Link>
          <a
            href="https://github.com/DanoGlez-Studio/Trimestra"
            className="text-muted no-underline hover:text-ink"
            rel="noopener noreferrer"
            target="_blank"
          >
            GitHub
          </a>
        </span>
      </div>
    </footer>
  );
}
