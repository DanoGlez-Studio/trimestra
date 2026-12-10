import type { Metadata } from "next";
import { PricingComparison } from "@/components/web/pricing-comparison";
import { PricingFaq } from "@/components/web/pricing-faq";
import { PricingPlans } from "@/components/web/pricing-plans";

export const metadata: Metadata = {
  title: "Precios",
  description:
    "Demo gratis, self-hosted gratis y planes alojados Autónomo, Pro y Gestoría. Precios sin impuestos y 14 días de prueba.",
};

export default function PreciosPage() {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-12 px-6 py-16 sm:py-20">
      <div className="flex max-w-[720px] flex-col items-center gap-4 text-center">
        <h1 className="m-0 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[56px]">
          Elige cómo usar Trimestra
        </h1>
        <p className="m-0 text-lg leading-relaxed text-muted">
          Demo y self-hosted son gratis. En hosted te lo mantenemos nosotros, con prueba de 14 días.
        </p>
      </div>

      <PricingPlans />

      <p className="m-0 max-w-[640px] text-center text-sm text-muted">
        Puedes pasar de self-hosted a alojado (y al revés) exportando tus datos. El código es
        source-available bajo FSL: úsalo en tu negocio, no lo revendás.
      </p>

      <PricingComparison />
      <PricingFaq />
    </div>
  );
}
