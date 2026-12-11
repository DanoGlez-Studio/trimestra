import { ButtonLink } from "@/components/ui/button";
import { DEMO_URL } from "@/lib/mode";

const EDITIONS = [
  {
    kind: "DEMO",
    name: "Demo",
    price: "Gratis",
    body: "La app con datos de ejemplo. Sin registro y sin que se envíe nada al exterior.",
    cta: "Abrir la demo",
    href: DEMO_URL,
    variant: "secondary" as const,
  },
  {
    kind: "SELF-HOSTED",
    name: "Self-hosted",
    price: "Gratis",
    body: "Instálalo con Docker en tu servidor. Tus datos no salen de tu máquina. Licencia FSL: puedes usarlo, no revenderlo.",
    cta: "Ver cómo instalarlo",
    href: "/instalar",
    variant: "secondary" as const,
  },
  {
    kind: "HOSTED",
    name: "Hosted",
    price: "6 €/mes",
    body: "Nosotros lo alojamos y lo actualizamos. Plan Autónomo con 14 días de prueba.",
    cta: "Ver precios",
    href: "/precios",
    variant: "primary" as const,
    hot: true,
  },
] as const;

export function LandingEditions() {
  return (
    <section className="mx-auto flex max-w-[1160px] flex-col gap-8 px-6 py-24">
      <div className="mx-auto max-w-[680px] text-center">
        <h2 className="m-0 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Tres formas de usarlo
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          El código es público y source-available (FSL): puedes autoalojarlo gratis, pero no
          revenderlo ni ofrecerlo como servicio a terceros.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {EDITIONS.map((edition) => (
          <article
            key={edition.kind}
            className={`flex flex-col gap-3.5 border p-6 ${
              "hot" in edition && edition.hot
                ? "border-chrome bg-chrome text-chrome-ink"
                : "border-border bg-surface text-ink"
            }`}
          >
            <span className="font-mono text-xs tracking-wider opacity-80">{edition.kind}</span>
            <h3 className="m-0 font-display text-2xl font-bold">{edition.name}</h3>
            <strong className="font-display text-3xl font-bold">{edition.price}</strong>
            <p
              className={`m-0 flex-1 text-sm leading-relaxed ${
                "hot" in edition && edition.hot ? "text-chrome-soft" : "text-muted"
              }`}
            >
              {edition.body}
            </p>
            <ButtonLink
              href={edition.href}
              variant={edition.variant}
              className={
                "hot" in edition && edition.hot
                  ? "bg-brand text-chrome hover:text-chrome"
                  : undefined
              }
            >
              {edition.cta}
            </ButtonLink>
          </article>
        ))}
      </div>
    </section>
  );
}
