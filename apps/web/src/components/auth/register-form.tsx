"use client";

import { REGIONS, type TaxRegion } from "@trimestra/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { setWorkspaceRegion } from "@/lib/actions/workspace";
import {
  AUTH_INPUT_ERROR,
  AuthField,
  AuthInput,
  FieldError,
} from "@/components/auth/fields";
import { ValidatedDemoGuard } from "@/components/auth/validated-demo-guard";

const REGION_ORDER: TaxRegion[] = ["canarias", "peninsula"];

interface RegisterErrors {
  name?: string;
  email?: string;
  password?: string;
  region?: string;
  terms?: string;
}

function passwordHint(password: string): string {
  if (!password) return "Mínimo 10 caracteres.";
  if (password.length < 10) return `Te faltan ${10 - password.length} caracteres.`;
  if (password.length < 14) return "Contraseña aceptable. Puedes alargarla un poco más.";
  return "Contraseña sólida.";
}

function validateRegister(values: {
  name: string;
  email: string;
  password: string;
  region: TaxRegion | "";
  terms: boolean;
}): RegisterErrors {
  const errors: RegisterErrors = {};
  if (!values.name.trim()) errors.name = "El nombre es obligatorio.";
  if (!values.email.trim()) {
    errors.email = "El email es obligatorio.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Introduce un email válido.";
  }
  if (!values.password) {
    errors.password = "La contraseña es obligatoria.";
  } else if (values.password.length < 10) {
    errors.password = "La contraseña debe tener al menos 10 caracteres.";
  }
  if (!values.region) errors.region = "Elige tu región fiscal.";
  if (!values.terms) errors.terms = "Debes aceptar los términos y la política de privacidad.";
  return errors;
}

/** Sign-up form. In the demo the button opens the demo notice; otherwise it creates the account. */
export function RegisterForm({
  demo,
  planLabel,
  nextHref,
}: {
  demo: boolean;
  planLabel: string | null;
  /** Where to go once the account exists. */
  nextHref: string;
}) {
  const baseId = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [region, setRegion] = useState<TaxRegion | "">("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function createAccount() {
    if (!region) return;
    setPending(true);
    setSubmitError(null);
    const { error } = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
    if (error) {
      setPending(false);
      setSubmitError(
        error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
          ? "Ya existe una cuenta con ese email. Entra con tu contraseña o con un enlace mágico."
          : "No hemos podido crear la cuenta. Inténtalo de nuevo.",
      );
      return;
    }
    await setWorkspaceRegion(region);
    router.push(nextHref);
  }

  const visible = showErrors ? errors : {};
  const hint = useMemo(() => passwordHint(password), [password]);

  function runValidation(): boolean {
    const next = validateRegister({ name, email, password, region, terms });
    setErrors(next);
    setShowErrors(true);
    return Object.keys(next).length === 0;
  }

  return (
    <form
      className="flex flex-col gap-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        runValidation();
      }}
      noValidate
    >
      {planLabel ? (
        <p className="m-0 rounded border border-border bg-surface-muted px-3 py-2.5 text-sm text-ink">
          Plan seleccionado: <strong>{planLabel}</strong>
        </p>
      ) : null}

      <AuthField label="Nombre" htmlFor={`${baseId}-name`}>
        <AuthInput
          id={`${baseId}-name`}
          name="name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(visible.name)}
          aria-describedby={visible.name ? `${baseId}-name-error` : undefined}
          className={visible.name ? AUTH_INPUT_ERROR : ""}
        />
        {visible.name ? <FieldError id={`${baseId}-name-error`}>{visible.name}</FieldError> : null}
      </AuthField>

      <AuthField label="Email" htmlFor={`${baseId}-email`}>
        <AuthInput
          id={`${baseId}-email`}
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(visible.email)}
          aria-describedby={visible.email ? `${baseId}-email-error` : undefined}
          className={visible.email ? AUTH_INPUT_ERROR : ""}
        />
        {visible.email ? <FieldError id={`${baseId}-email-error`}>{visible.email}</FieldError> : null}
      </AuthField>

      <AuthField label="Contraseña" htmlFor={`${baseId}-password`}>
        <AuthInput
          id={`${baseId}-password`}
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(visible.password)}
          aria-describedby={`${baseId}-password-hint${visible.password ? ` ${baseId}-password-error` : ""}`}
          className={visible.password ? AUTH_INPUT_ERROR : ""}
        />
        <span id={`${baseId}-password-hint`} className="font-normal text-muted">
          {hint}
        </span>
        {visible.password ? (
          <FieldError id={`${baseId}-password-error`}>{visible.password}</FieldError>
        ) : null}
      </AuthField>

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-0.5 text-[13px] font-medium text-ink">Región fiscal</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-required="true">
          {REGION_ORDER.map((id) => {
            const config = REGIONS[id];
            const selected = region === id;
            return (
              <label
                key={id}
                className={`flex cursor-pointer flex-col gap-1 rounded border p-3.5 ${
                  selected
                    ? "border-2 border-action bg-[var(--chip-info-bg)]"
                    : "border-border bg-surface"
                }`}
              >
                <input
                  type="radio"
                  name="region"
                  value={id}
                  checked={selected}
                  onChange={() => setRegion(id)}
                  className="sr-only"
                />
                <strong className="text-sm text-ink">{config.label}</strong>
                <span className="text-[12px] font-normal text-muted">
                  {config.tax} · modelos {config.quarterlyModel} y {config.annualModel}
                </span>
              </label>
            );
          })}
        </div>
        {visible.region ? <FieldError id={`${baseId}-region-error`}>{visible.region}</FieldError> : null}
      </fieldset>

      <label className="flex items-start gap-2.5 text-sm font-normal text-ink">
        <input
          id={`${baseId}-terms`}
          type="checkbox"
          checked={terms}
          onChange={(event) => setTerms(event.target.checked)}
          aria-invalid={Boolean(visible.terms)}
          aria-describedby={visible.terms ? `${baseId}-terms-error` : undefined}
          className="mt-0.5 size-[18px] rounded border-border-strong"
        />
        <span>
          Acepto los términos y la{" "}
          <span className="text-link">política de privacidad</span>.
        </span>
      </label>
      {visible.terms ? <FieldError id={`${baseId}-terms-error`}>{visible.terms}</FieldError> : null}

      <ValidatedDemoGuard
        demo={demo}
        title="El registro abrirá pronto"
        message="Las cuentas aún no están disponibles. La demo muestra todo lo que podrás hacer cuando abras la tuya."
        onValidate={() => !pending && runValidation()}
        onAction={createAccount}
      >
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </ValidatedDemoGuard>

      {submitError ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {submitError}
        </p>
      ) : null}

      <p className="m-0 text-center text-sm text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-medium text-link no-underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
