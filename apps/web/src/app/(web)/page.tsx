import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { LandingEditions } from "@/components/web/landing-editions";
import { LandingFeatures } from "@/components/web/landing-features";
import { LandingPreview } from "@/components/web/landing-preview";
import { DEMO_URL } from "@/lib/mode";

export const metadata: Metadata = {
  title: "Facturas, gastos e impuestos para autónomos",
  description:
    "Panel para autónomos en España: facturas, gastos e impuestos trimestrales con IGIC e IVA. Source-available (FSL).",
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
            El panel para autónomos en España que factura, ordena tus gastos y te dice cada
            trimestre cuánto vas a pagar a Hacienda. Con IGIC de serie para Canarias.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink
              href={DEMO_URL}
              variant="brand"
              className="px-[22px] py-[15px] text-base"
            >
              Probar la demo · sin registro
            </ButtonLink>
            <ButtonLink
              href="/precios"
              variant="chrome"
              className="px-[22px] py-[15px] text-base"
            >
              Ver precios
            </ButtonLink>
          </div>
          <code className="max-w-full overflow-x-auto whitespace-nowrap border border-chrome-border bg-chrome-raised px-3.5 py-2.5 font-mono text-[13px] text-chrome-soft">
            docker run -p 3000:3000 ghcr.io/danoglez-studio/trimestra:latest
          </code>
          <LandingPreview />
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
              <li>Tickets sueltos en carpetas &quot;Desgravar&quot;</li>
              <li>Calcular el trimestre con fórmulas</li>
              <li>Buscar recibos entre carpetas por cliente</li>
            </ul>
          </div>
          <div className="flex flex-col gap-3.5 border border-chrome bg-chrome p-7 text-chrome-ink">
            <span className="text-[13px] font-semibold text-brand">CON TRIMESTRA</span>
            <h3 className="m-0 font-display text-[26px] font-bold">Un panel que lo ordena solo</h3>
            <ul className="m-0 list-disc space-y-1 pl-[18px] text-[15px] leading-relaxed text-chrome-soft">
              <li>PDF profesional de cada factura</li>
              <li>Cada gasto, guardado en su trimestre</li>
              <li>Modelos 130 y 420 (o 303) estimados al día</li>
              <li>Lo que te deben, siempre a la vista</li>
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
          Trimestra es source-available bajo licencia FSL. Si prefieres no preocuparte de
          servidores, te lo alojamos nosotros.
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
