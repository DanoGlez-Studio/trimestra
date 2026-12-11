"use client";

import { REGIONS, type TaxRegion } from "@trimestra/core";
import Link from "next/link";
import { useId, useState } from "react";
import {
  AUTH_INPUT,
  AUTH_INPUT_ERROR,
  AuthField,
  AuthInput,
  FieldError,
} from "@/components/auth/fields";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

const NEXT_CTA =
  "inline-flex min-h-11 items-center justify-center rounded bg-chrome px-5 py-[11px] text-sm font-semibold text-chrome-ink";

const STEPS = ["Datos fiscales", "Región", "Logo", "Primera factura"] as const;
const REGION_ORDER: TaxRegion[] = ["canarias", "peninsula"];

interface FiscalErrors {
  fullName?: string;
  nif?: string;
  address?: string;
}

function validateFiscal(values: {
  fullName: string;
  nif: string;
  address: string;
}): FiscalErrors {
  const errors: FiscalErrors = {};
  if (!values.fullName.trim()) errors.fullName = "El nombre es obligatorio.";
  if (!values.nif.trim()) {
    errors.nif = "El NIF es obligatorio.";
  } else if (values.nif.trim().length !== 9) {
    errors.nif = "El NIF debe tener 9 caracteres.";
  }
  if (!values.address.trim()) errors.address = "La dirección fiscal es obligatoria.";
  return errors;
}

/** Multi-step onboarding wizard; ends in the checkout, or in /app when there is nothing to pay. */
export function OnboardingWizard({ checkoutHref }: { checkoutHref: string | null }) {
  const baseId = useId();
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState("");
  const [nif, setNif] = useState("");
  const [address, setAddress] = useState("");
  const [region, setRegion] = useState<TaxRegion>("canarias");
  const [irpfStarter, setIrpfStarter] = useState(false);
  const [nextNumber, setNextNumber] = useState("0001-27");
  const [errors, setErrors] = useState<FiscalErrors>({});
  const [showErrors, setShowErrors] = useState(false);

  const visible = showErrors ? errors : {};

  function goNext() {
    if (step === 0) {
      const next = validateFiscal({ fullName, nif, address });
      setErrors(next);
      setShowErrors(true);
      if (Object.keys(next).length > 0) return;
    }
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  }

  function goBack() {
    setStep((current) => Math.max(0, current - 1));
  }

  const isLast = step === STEPS.length - 1;
  const nextLabel =
    step === 2 ? "Saltar o continuar" : isLast ? (checkoutHref ? "Empezar la prueba gratis" : "Ir a mi panel") : "Continuar";

  return (
    <div className="flex min-h-full flex-col items-center gap-7 bg-bg px-6 py-10 text-ink">
      <div className="flex items-center gap-2.5">
        <Logo size={24} />
        <strong className="font-display text-[19px]">Trimestra</strong>
      </div>

      <ol aria-label="Pasos" className="m-0 flex w-full max-w-[680px] list-none gap-2 p-0">
        {STEPS.map((label, index) => {
          const current = index === step;
          const done = index < step;
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className={`flex flex-1 flex-col gap-2 text-[13px] ${
                index <= step ? "font-semibold text-ink" : "font-normal text-subtle"
              }`}
            >
              <span
                className={`h-1 rounded-sm ${
                  done ? "bg-brand" : current ? "bg-action" : "bg-border"
                }`}
              />
              {label}
            </li>
          );
        })}
      </ol>

      <section className="flex w-full max-w-[680px] flex-col gap-[18px] rounded border border-border bg-surface p-8 max-sm:p-5">
        {step === 0 ? (
          <div className="flex flex-col gap-4">
            <h1 className="m-0 font-display text-[30px]">Tus datos fiscales</h1>
            <p className="m-0 text-[15px] text-muted">
              Aparecerán en tus facturas. Puedes cambiarlos cuando quieras.
            </p>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <AuthField label="Nombre y apellidos" htmlFor={`${baseId}-name`} className="sm:col-span-1">
                <AuthInput
                  id={`${baseId}-name`}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  aria-invalid={Boolean(visible.fullName)}
                  aria-describedby={visible.fullName ? `${baseId}-name-error` : undefined}
                  className={visible.fullName ? AUTH_INPUT_ERROR : ""}
                />
                {visible.fullName ? (
                  <FieldError id={`${baseId}-name-error`}>{visible.fullName}</FieldError>
                ) : null}
              </AuthField>
              <AuthField label="NIF" htmlFor={`${baseId}-nif`}>
                <AuthInput
                  id={`${baseId}-nif`}
                  value={nif}
                  onChange={(event) => setNif(event.target.value)}
                  aria-invalid={Boolean(visible.nif)}
                  aria-describedby={visible.nif ? `${baseId}-nif-error` : undefined}
                  className={`font-mono ${visible.nif ? AUTH_INPUT_ERROR : ""}`}
                />
                {visible.nif ? <FieldError id={`${baseId}-nif-error`}>{visible.nif}</FieldError> : null}
              </AuthField>
              <AuthField label="Dirección fiscal" htmlFor={`${baseId}-address`} className="sm:col-span-2">
                <AuthInput
                  id={`${baseId}-address`}
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  aria-invalid={Boolean(visible.address)}
                  aria-describedby={visible.address ? `${baseId}-address-error` : undefined}
                  className={visible.address ? AUTH_INPUT_ERROR : ""}
                />
                {visible.address ? (
                  <FieldError id={`${baseId}-address-error`}>{visible.address}</FieldError>
                ) : null}
              </AuthField>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <h1 className="m-0 font-display text-[30px]">¿Dónde tributas?</h1>
            <p className="m-0 text-[15px] text-muted">
              Así sabremos qué impuesto poner en tus facturas y qué modelos calcular.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {REGION_ORDER.map((id) => {
                const config = REGIONS[id];
                const selected = region === id;
                const shortLabel = id === "canarias" ? "Canarias" : "Península y Baleares";
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setRegion(id)}
                    className={`flex flex-col gap-1 rounded border-2 p-[18px] text-left text-ink ${
                      selected
                        ? "border-action bg-[var(--chip-info-bg)]"
                        : "border-border bg-surface"
                    }`}
                  >
                    <strong className="text-[17px]">{shortLabel}</strong>
                    <span className="text-[13px] text-muted">
                      {config.tax} · modelos {config.quarterlyModel} y {config.annualModel}
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={irpfStarter}
                onChange={(event) => setIrpfStarter(event.target.checked)}
                className="size-[18px] rounded border-border-strong"
              />
              Aplico la retención de IRPF del 7 % (primeros años de actividad)
            </label>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-4">
            <h1 className="m-0 font-display text-[30px]">Tu logo</h1>
            <p className="m-0 text-[15px] text-muted">
              Saldrá en tus facturas y en el portal de tus clientes. Puedes saltarte este paso.
            </p>
            <div
              className="flex h-[180px] w-full items-center justify-center rounded border-2 border-dashed border-border-strong bg-surface-muted text-sm text-muted"
              role="group"
              aria-label="Zona para subir el logo"
            >
              Arrastra aquí tu logo (PNG o SVG)
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-4">
            <h1 className="m-0 font-display text-[30px]">Tu primera factura</h1>
            <p className="m-0 text-[15px] text-muted">
              Empieza por la siguiente que te toque emitir, o importa las que ya tienes.
            </p>
            <AuthField label="Número de la siguiente factura" htmlFor={`${baseId}-number`}>
              <input
                id={`${baseId}-number`}
                value={nextNumber}
                onChange={(event) => setNextNumber(event.target.value)}
                className={`${AUTH_INPUT} font-mono`}
              />
            </AuthField>
            {checkoutHref ? null : (
              <div className="flex flex-wrap gap-2.5">
                <ButtonLink href="/app/facturas/nueva" className="min-w-[200px] flex-1">
                  Crear mi primera factura
                </ButtonLink>
                <ButtonLink
                  href="/app/ajustes"
                  variant="secondary"
                  className="min-w-[200px] flex-1"
                >
                  Importar desde hojas de cálculo
                </ButtonLink>
              </div>
            )}
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-border pt-4">
          {step > 0 ? (
            <button
              type="button"
              onClick={goBack}
              className="min-h-11 border-0 bg-transparent px-0 text-sm text-muted"
            >
              ← Atrás
            </button>
          ) : (
            <span />
          )}
          {isLast ? (
            <Link href={checkoutHref ?? "/app"} className={NEXT_CTA}>
              {nextLabel}
            </Link>
          ) : (
            <button type="button" onClick={goNext} className={NEXT_CTA}>
              {nextLabel}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
