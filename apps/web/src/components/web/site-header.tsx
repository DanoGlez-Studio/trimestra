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
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-8 gap-y-3 px-6 py-5 max-md:justify-between max-md:gap-x-4 max-md:pb-0 max-md:pt-4">
        <Link href="/" className="flex items-center gap-2.5 no-underline">
          <Logo size={26} />
          <strong className="font-display text-xl font-bold text-white">Trimestra</strong>
        </Link>

        <nav aria-label="Principal" className="flex flex-1 gap-x-[22px] text-sm max-md:order-last max-md:-mx-6 max-md:basis-[calc(100%+3rem)] max-md:overflow-x-auto max-md:px-6 max-md:[&>a]:py-3.5">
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

        <div className="flex items-center gap-3 max-md:gap-2">
          <Link href="/login" className="px-1 py-3 text-sm text-chrome-ink no-underline hover:text-brand">
            Entrar
          </Link>
          <ButtonLink
            href="/registro"
            variant="brand"
          >
            Crear cuenta
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
