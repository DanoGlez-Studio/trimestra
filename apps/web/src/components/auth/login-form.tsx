"use client";

import Link from "next/link";
import { useId, useState } from "react";
import {
  AUTH_INPUT_ERROR,
  AuthField,
  AuthInput,
  FieldError,
} from "@/components/auth/fields";
import { ValidatedDemoGuard } from "@/components/auth/validated-demo-guard";

interface LoginErrors {
  email?: string;
  password?: string;
}

function validateEmail(email: string): string | undefined {
  if (!email.trim()) return "El email es obligatorio.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Introduce un email válido.";
  return undefined;
}

/** Login form UI only; password and magic-link actions use DemoGuardButton. */
export function LoginForm({ demo }: { demo: boolean }) {
  const baseId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [mode, setMode] = useState<"password" | "magic">("password");

  const visible = showErrors ? errors : {};

  function validateFor(action: "password" | "magic"): boolean {
    const next: LoginErrors = {};
    const emailError = validateEmail(email);
    if (emailError) next.email = emailError;
    if (action === "password" && !password) {
      next.password = "La contraseña es obligatoria.";
    }
    setErrors(next);
    setShowErrors(true);
    setMode(action);
    return Object.keys(next).length === 0;
  }

  return (
    <form
      className="flex flex-col gap-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        validateFor("password");
      }}
      noValidate
    >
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
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(visible.password && mode === "password")}
          aria-describedby={
            visible.password && mode === "password" ? `${baseId}-password-error` : undefined
          }
          className={visible.password && mode === "password" ? AUTH_INPUT_ERROR : ""}
        />
        {visible.password && mode === "password" ? (
          <FieldError id={`${baseId}-password-error`}>{visible.password}</FieldError>
        ) : null}
      </AuthField>

      <ValidatedDemoGuard
        demo={demo}
        title="El acceso abrirá pronto"
        message="Las cuentas aún no están disponibles. Abre la demo para recorrer la aplicación con datos de ejemplo."
        onValidate={() => validateFor("password")}
      >
        Entrar
      </ValidatedDemoGuard>

      <ValidatedDemoGuard
        demo={demo}
        title="Este enlace no se enviará"
        message="En la demo no se envían emails. Crea tu cuenta en la versión alojada para recibir un enlace mágico de acceso."
        variant="secondary"
        onValidate={() => validateFor("magic")}
      >
        Enviarme un enlace mágico
      </ValidatedDemoGuard>

      <p className="m-0 text-center text-sm text-muted">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-medium text-link no-underline">
          Crear cuenta
        </Link>
      </p>
    </form>
  );
}
