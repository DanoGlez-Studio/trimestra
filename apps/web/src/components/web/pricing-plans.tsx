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
  priceAnnual: string | null;
  perMonthly: string;
  perAnnual: string | null;
  desc: string;
  items: string[];
  cta: string;
  href: string;
  hot?: boolean;
  /** Announced but not on sale: shown without a price or a way to buy it. */
  soon?: boolean;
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
    desc: "Estamos preparando un plan con más funciones. Todavía no se puede contratar.",
    items: ["Portal de clientes"],
    cta: "Ver en qué trabajamos",
    href: "/novedades",
    soon: true,
  },
  {
    id: "gestoria",
    kind: "ALOJADO",
    name: "Gestoría",
    priceMonthly: "29 €",
    priceAnnual: null,
    perMonthly: "al mes",
    perAnnual: null,
    desc: "Para gestionar varios autónomos desde una sola cuenta. Todavía no se puede contratar.",
    items: ["Varios autónomos en una cuenta"],
    cta: "Ver en qué trabajamos",
    href: "/novedades",
    soon: true,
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
        El precio que ves es el que pagas. El plan alojado incluye 14 días de prueba.
      </p>

      <div className="grid w-full grid-cols-1 gap-[18px] sm:grid-cols-2 xl:grid-cols-5">
        {PLANS.map((plan) => {
          const annualLocked = period === "annual" && plan.priceAnnual === null;
          const price =
            period === "annual" && plan.priceAnnual != null ? plan.priceAnnual : plan.priceMonthly;
          const per =
            period === "annual" && plan.perAnnual != null ? plan.perAnnual : plan.perMonthly;

          return (
            <article
              key={plan.id}
              className={`flex flex-col gap-3.5 p-[26px] ${
                plan.hot
                  ? "border border-chrome bg-chrome text-chrome-ink"
                  : "border border-border bg-surface text-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs tracking-wider opacity-80">{plan.kind}</span>
                {plan.hot ? (
                  <span className="bg-brand px-1.5 py-0.5 text-[11px] font-bold text-chrome">
                    RECOMENDADO
                  </span>
                ) : null}
              </div>
              <h2 className="m-0 font-display text-[26px] font-bold">{plan.name}</h2>
              {plan.soon ? (
                <strong className="font-display text-2xl font-bold">Próximamente</strong>
              ) : (
                <div className="flex items-baseline gap-1.5">
                  <strong className="font-display text-4xl font-bold">{price}</strong>
                  <span className="text-sm opacity-80">{annualLocked ? "solo mensual" : per}</span>
                </div>
              )}
              <span className="text-sm leading-relaxed opacity-85">{plan.desc}</span>
              <ul className="m-0 flex-1 list-disc space-y-1 pl-[18px] text-sm leading-relaxed">
                {plan.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <ButtonLink
                href={
                  plan.href.startsWith("/registro")
                    ? `${plan.href}&cycle=${period === "annual" && plan.priceAnnual ? "year" : "month"}`
                    : plan.href
                }
                variant={plan.hot ? "primary" : "secondary"}
                className={
                  plan.hot
                    ? "border border-brand bg-brand text-center text-[15px] font-semibold text-chrome hover:text-chrome"
                    : "text-center text-[15px] font-semibold"
                }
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
