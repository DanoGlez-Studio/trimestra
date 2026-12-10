import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { LandingEditions } from "@/components/web/landing-editions";
import { LandingFeatures } from "@/components/web/landing-features";

export const metadata: Metadata = {
  title: "Facturas, gastos e impuestos para autónomos",
  description:
    "Panel para autónomos en España: facturas, gastos con foto del ticket e impuestos trimestrales con IGIC e IVA. Source-available (FSL).",
};

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-chrome text-chrome-ink [background-image:repeating-linear-gradient(30deg,rgba(255,255,255,0.03)_0_1px,transparent_1px_46px),repeating-linear-gradient(150deg,rgba(255,255,255,0.03)_0_1px,transparent_1px_46px)]">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-[22px] px-6 pb-0 pt-16 text-center sm:pt-20">
          <span className="font-mono text-xs tracking-[0.1em] text-brand">
            SOURCE-AVAILABLE · HECHO EN CANARIAS
          </span>
          <h1 className="m-0 max-w-[940px] font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
            Tus facturas, gastos e impuestos,{" "}
            <span className="text-brand">sin hojas de cálculo.</span>
          </h1>
          <p className="m-0 max-w-[680px] text-lg leading-relaxed text-chrome-soft sm:text-xl">
            El panel para autónomos en España que factura, guarda tus tickets y te dice cada
            trimestre cuánto vas a pagar a Hacienda. Con IGIC de serie para Canarias.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink
              href="/app"
              className="bg-brand px-[22px] py-[15px] text-base font-semibold text-chrome hover:text-chrome"
            >
              Probar la demo · sin registro
            </ButtonLink>
            <ButtonLink
              href="/precios"
              variant="secondary"
              className="border-chrome-border bg-transparent px-[22px] py-[15px] text-base font-semibold text-chrome-ink hover:text-chrome-ink"
            >
              Ver precios
            </ButtonLink>
          </div>
          <code className="border border-chrome-border bg-chrome-raised px-3.5 py-2.5 font-mono text-[13px] text-chrome-soft">
            docker run -p 3000:3000 ghcr.io/danoglez-studio/trimestra:latest
          </code>
          <div className="relative mt-6 h-[280px] w-full max-w-[1060px] overflow-hidden border border-b-0 border-chrome-border shadow-[0_-20px_80px_rgba(22,119,240,0.25)] sm:h-[420px] lg:h-[520px]">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-full bg-chrome-raised"
              aria-hidden="true"
            >
              <div className="flex h-10 items-center gap-2 border-b border-chrome-border px-4">
                <span className="size-2.5 rounded-full bg-chrome-border" />
                <span className="size-2.5 rounded-full bg-chrome-border" />
                <span className="size-2.5 rounded-full bg-chrome-border" />
                <span className="ml-3 font-mono text-xs text-chrome-muted">trimestra · demo</span>
              </div>
              <div className="grid h-[calc(100%-2.5rem)] grid-cols-[140px_1fr] sm:grid-cols-[180px_1fr]">
                <div className="border-r border-chrome-border bg-chrome p-4">
                  <div className="mb-4 h-3 w-20 rounded bg-chrome-border" />
                  <div className="space-y-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-2.5 rounded bg-chrome-border/80" style={{ width: `${70 - i * 6}%` }} />
                    ))}
                  </div>
                </div>
                <div className="space-y-4 bg-bg p-5">
                  <div className="h-4 w-40 rounded bg-border" />
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-20 rounded border border-border bg-surface" />
                    ))}
                  </div>
                  <div className="h-32 rounded border border-border bg-surface sm:h-48" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <LandingFeatures />

      <section className="bg-surface-muted">
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-6 px-6 py-24 lg:grid-cols-2">
          <div className="flex flex-col gap-3.5 border border-border bg-surface p-7">
            <span className="text-[13px] font-semibold text-danger">ANTES</span>
            <h3 className="m-0 font-display text-[26px] font-bold text-ink">
              Una hoja por año, una pestaña por factura
            </h3>
            <ul className="m-0 list-disc space-y-1 pl-[18px] text-[15px] leading-relaxed text-muted">
              <li>Exportar cada factura a PDF a mano</li>
              <li>Tickets sueltos en carpetas &quot;Desgrabar&quot;</li>
              <li>Calcular el trimestre con fórmulas</li>
              <li>Buscar recibos entre carpetas por cliente</li>
            </ul>
          </div>
          <div className="flex flex-col gap-3.5 border border-chrome bg-chrome p-7 text-chrome-ink">
            <span className="text-[13px] font-semibold text-brand">CON TRIMESTRA</span>
            <h3 className="m-0 font-display text-[26px] font-bold">Un panel que lo ordena solo</h3>
            <ul className="m-0 list-disc space-y-1 pl-[18px] text-[15px] leading-relaxed text-chrome-soft">
              <li>PDF profesional al emitir, con tu logo</li>
              <li>Foto del ticket y gasto guardado en su trimestre</li>
              <li>Modelos 130 y 420 (o 303) estimados al día</li>
              <li>Importa tus hojas actuales en minutos</li>
            </ul>
          </div>
        </div>
      </section>

      <LandingEditions />

      <section className="mx-auto flex max-w-[1160px] flex-col items-center gap-[18px] px-6 py-24 text-center">
        <h2 className="m-0 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Gratis si te lo instalas tú.
        </h2>
        <p className="m-0 max-w-[620px] text-lg leading-relaxed text-muted">
          Trimestra es source-available bajo licencia FSL. Si prefieres no preocuparte de servidores
          ni copias de seguridad, te lo alojamos nosotros.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/precios" className="px-[22px] py-[15px] font-semibold">
            Ver planes
          </ButtonLink>
          <ButtonLink
            href="https://github.com/DanoGlez-Studio/Trimestra"
            variant="secondary"
            className="px-[22px] py-[15px] font-semibold"
            target="_blank"
            rel="noopener noreferrer"
          >
            Código en GitHub
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
