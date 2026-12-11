"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { AuthField, AuthInput, FieldError } from "@/components/auth/fields";
import { ValidatedDemoGuard } from "@/components/auth/validated-demo-guard";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const LINK = "font-medium text-link no-underline";

/** Asks for the reset email. The answer is the same whether or not the account exists. */
export function RequestResetForm({ demo }: { demo: boolean }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  function validate(): boolean {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    setError(valid ? null : "Introduce un email válido.");
    return valid;
  }

  async function send() {
    setPending(true);
    const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/restablecer" });
    setPending(false);
    if (result.error) setError("No hemos podido enviar el enlace. Espera un momento e inténtalo de nuevo.");
    else setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className="m-0 text-[15px] leading-relaxed text-muted">
        Si hay una cuenta con ese email, te llegará un enlace para crear una contraseña nueva. Caduca en 1 hora. Mira
        también en el correo no deseado.
      </p>
    );
  }

  return (
    <form className="flex flex-col gap-[18px]" onSubmit={(event) => event.preventDefault()} noValidate>
      <p className="m-0 text-[15px] leading-relaxed text-muted">
        Escribe el email de tu cuenta y te enviaremos un enlace para elegir otra.
      </p>
      <AuthField label="Email" htmlFor={id}>
        <AuthInput
          id={id}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
      </AuthField>
      <ValidatedDemoGuard
        demo={demo}
        title="Este enlace no se enviará"
        message="En la demo no hay cuentas ni se envían emails."
        onValidate={() => !pending && validate()}
        onAction={send}
      >
        {pending ? "Enviando…" : "Enviarme el enlace"}
      </ValidatedDemoGuard>
      <Link href="/login" className={`self-center text-sm ${LINK}`}>
        Volver a entrar
      </Link>
    </form>
  );
}

/** Chooses the new password with the token of the emailed link. */
export function NewPasswordForm({ token }: { token: string | null }) {
  const id = useId();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"form" | "pending" | "done" | "expired">(token ? "form" : "expired");

  async function save() {
    if (!token || state === "pending") return;
    if (password.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres.");
      return;
    }
    setError(null);
    setState("pending");
    const result = await authClient.resetPassword({ newPassword: password, token });
    if (!result.error) setState("done");
    else if (result.error.code === "INVALID_TOKEN") setState("expired");
    else {
      setState("form");
      setError("No hemos podido guardar la contraseña. Inténtalo de nuevo.");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="m-0 text-[15px] leading-relaxed text-muted">
        Contraseña guardada. Hemos cerrado las sesiones que tenías abiertas.{" "}
        <Link href="/login" className={LINK}>
          Entra con la nueva
        </Link>
        .
      </p>
    );
  }
  if (state === "expired") {
    return (
      <p role="alert" className="m-0 text-[15px] leading-relaxed text-muted">
        Este enlace ya no es válido: ha caducado o ya se ha usado.{" "}
        <Link href="/recuperar" className={LINK}>
          Pide otro
        </Link>
        .
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      noValidate
    >
      <AuthField label="Contraseña nueva" htmlFor={id}>
        <AuthInput
          id={id}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
        />
        <span id={`${id}-hint`} className="font-normal text-muted">
          Mínimo 10 caracteres.
        </span>
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
      </AuthField>
      <Button type="submit" disabled={state === "pending"} className="w-full">
        {state === "pending" ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}
