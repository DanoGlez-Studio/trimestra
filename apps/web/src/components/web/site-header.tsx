import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { DEMO_URL } from "@/lib/mode";

const NAV = [
  { href: "/#funciones", label: "Funciones" },
  { href: "/precios", label: "Precios" },
  { href: "/novedades", label: "Novedades" },
  { href: DEMO_URL, label: "Demo" },
  { href: "https://github.com/DanoGlez-Studio/Trimestra", label: "GitHub", external: true },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-chrome-border bg-chrome text-chrome-ink">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-4 px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5 no-underline">
          <Logo size={26} />
          <strong className="font-display text-xl font-bold text-white">Trimestra</strong>
        </Link>

        <nav aria-label="Principal" className="flex flex-1 flex-wrap gap-x-[22px] gap-y-2 text-sm">
          {NAV.map((item) =>
            "external" in item && item.external ? (
              <a
                key={item.href}
                href={item.href}
                className="text-chrome-soft no-underline hover:text-chrome-ink"
                rel="noopener noreferrer"
                target="_blank"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="text-chrome-soft no-underline hover:text-chrome-ink"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/login" className="text-sm text-chrome-ink no-underline hover:text-brand">
            Entrar
          </Link>
          <ButtonLink
            href="/registro"
            className="bg-brand px-4 py-[11px] font-semibold text-chrome hover:text-chrome"
          >
            Crear cuenta
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
