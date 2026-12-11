"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { DEMO_URL } from "@/lib/mode";

type Period = "monthly" | "annual";

type Plan = {
  id: string;
  kind: string;
  name: string;
  priceMonthly: string;
  priceAnnual: string;
  perMonthly: string;
  perAnnual: string;
  desc: string;
  items: string[];
  cta: string;
  href: string;
  hot?: boolean;
};

const PLANS: Plan[] = [
  {
    id: "demo",
    kind: "DEMO",
    name: "Demo",
    priceMonthly: "Gratis",
    priceAnnual: "Gratis",
    perMonthly: "sin registro",
    perAnnual: "sin registro",
    desc: "Datos de ejemplo que se borran cada día. Ideal para enseñárselo a tu gestoría.",
    items: ["Recorre la aplicación", "Nada se envía al exterior", "Sin tarjeta ni cuenta"],
    cta: "Abrir la demo",
    href: DEMO_URL,
  },
  {
    id: "selfhosted",
    kind: "SELF-HOSTED",
    name: "Self-hosted",
    priceMonthly: "0 €",
    priceAnnual: "0 €",
    perMonthly: "para siempre",
    perAnnual: "para siempre",
    desc: "En tu servidor con Docker. Tus datos nunca salen de tu máquina.",
    items: [
      "Facturas, presupuestos y gastos",
      "Impuestos trimestrales",
      "Actualizaciones desde GitHub",
      "Soporte de la comunidad",
    ],
    cta: "Ver la guía de instalación",
    href: "/instalar",
  },
  {
    id: "autonomo",
    kind: "ALOJADO",
    name: "Autónomo",
    priceMonthly: "6 €",
    priceAnnual: "60 €",
    perMonthly: "al mes",
    perAnnual: "al año",
    desc: "Facturas, presupuestos, gastos e impuestos trimestrales. Nosotros nos ocupamos del servidor.",
    items: [
      "Facturas y presupuestos en PDF",
      "Envío de facturas por email",
      "Cobros, clientes y gastos",
      "Estimación de impuestos trimestrales",
      "Importación desde Excel o CSV",
      "14 días de prueba",
    ],
    cta: "Empezar prueba",
    href: "/registro?plan=autonomo",
    hot: true,
  },
  {
    id: "pro",
    kind: "ALOJADO",
    name: "Pro",
    priceMonthly: "12 €",
    priceAnnual: "120 €",
    perMonthly: "al mes",
    perAnnual: "al año",
    desc: "Para trabajar menos en el papeleo: tus clientes, tus tickets y tu gestoría, en el mismo sitio.",
    items: [
      "Todo lo del plan Autónomo",
      "Portal para tus clientes: ven sus facturas y aceptan presupuestos",
      "Gastos desde la foto del ticket",
      "Facturas recurrentes y recordatorios de cobro",
      "Acceso para tu gestoría (3 personas)",
      "Tu logo y tu diseño en facturas y presupuestos",
    ],
    cta: "Empezar prueba",
    href: "/registro?plan=pro",
  },
];

export function PricingPlans() {
  const [period, setPeriod] = useState<Period>("monthly");

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div
        role="group"
        aria-label="Periodo de pago"
        className="flex gap-1 rounded bg-border p-1"
      >
        {(
          [
            ["monthly", "Mensual"],
            ["annual", "Anual · 2 meses gratis"],
          ] as const
        ).map(([value, label]) => {
          const on = period === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={on}
              onClick={() => setPeriod(value)}
              className={`rounded-[3px] border-0 px-[18px] py-2.5 text-sm font-semibold text-ink ${
                on ? "bg-surface" : "bg-transparent"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <p className="m-0 text-center text-sm text-muted">
        El precio que ves es el que pagas. Los planes alojados incluyen 14 días de prueba.
      </p>

      <div className="grid w-full grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const annual = period === "annual";
          return (
            <article
              key={plan.id}
              className={`flex flex-col gap-3.5 border p-[26px] ${
                plan.hot ? "border-chrome bg-chrome text-chrome-ink" : "border-border bg-surface text-ink"
              }`}
            >
              <div className="flex min-h-[22px] items-center justify-between gap-2">
                <span className="font-mono text-xs tracking-wider opacity-80">{plan.kind}</span>
                {plan.hot ? (
                  <span className="bg-brand px-1.5 py-0.5 text-[11px] font-bold text-chrome">RECOMENDADO</span>
                ) : null}
              </div>
              <h2 className="m-0 font-display text-[26px] font-bold">{plan.name}</h2>
              <div className="flex items-baseline gap-1.5">
                <strong className="whitespace-nowrap font-display text-4xl font-bold">
                  {annual ? plan.priceAnnual : plan.priceMonthly}
                </strong>
                <span className="text-sm opacity-80">{annual ? plan.perAnnual : plan.perMonthly}</span>
              </div>
              <p className="m-0 text-sm leading-relaxed opacity-85">{plan.desc}</p>
              <ul className="m-0 flex-1 list-disc space-y-1 pl-[18px] text-sm leading-relaxed">
                {plan.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <ButtonLink
                href={plan.href.startsWith("/registro") ? `${plan.href}&cycle=${annual ? "year" : "month"}` : plan.href}
                variant={plan.hot ? "brand" : "secondary"}
                className="text-[15px] font-semibold"
              >
                {plan.cta}
              </ButtonLink>
            </article>
          );
        })}
      </div>

    </div>
  );
}
