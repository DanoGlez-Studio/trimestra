"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AUTH_INPUT_ERROR, AuthField, AuthInput, FieldError } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cleanLoginCode, LOGIN_CODE_LENGTH, loginCodeError } from "@/lib/login-code";

/** Second step of the login: the code sent by email after a correct password. */
export function LoginCodeForm({
  email,
  onVerified,
  onBack,
}: {
  email: string;
  onVerified: () => void;
  onBack: () => void;
}) {
  const baseId = useId();
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const requested = useRef(false);

  async function sendCode(again: boolean) {
    setPending(true);
    setError(null);
    setInfo(null);
    const { error } = await authClient.twoFactor.sendOtp();
    setPending(false);
    if (error) setError(loginCodeError(error));
    else if (again) {
      setCode("");
      setInfo("Te hemos enviado otro código. El anterior ya no sirve.");
    }
  }

  useEffect(() => {
    // Strict mode runs effects twice in development: one email is enough.
    if (requested.current) return;
    requested.current = true;
    void sendCode(false);
  }, []);

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setInfo(null);
    if (code.length !== LOGIN_CODE_LENGTH) {
      setError(`Escribe las ${LOGIN_CODE_LENGTH} cifras del código.`);
      return;
    }
    setPending(true);
    setError(null);
    const { error } = await authClient.twoFactor.verifyOtp({ code, trustDevice });
    setPending(false);
    if (error) {
      setCode("");
      setError(loginCodeError(error));
      return;
    }
    onVerified();
  }

  return (
    <form className="flex flex-col gap-[18px]" onSubmit={verify} noValidate>
      <p className="m-0 text-sm leading-relaxed text-muted">
        Te hemos enviado un código a <strong className="break-words font-medium text-ink">{email}</strong>. Caduca en 10
        minutos. Si no lo ves, mira en la carpeta de spam.
      </p>

      <AuthField label="Código de verificación" htmlFor={`${baseId}-code`}>
        <AuthInput
          id={`${baseId}-code`}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          value={code}
          onChange={(event) => setCode(cleanLoginCode(event.target.value))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${baseId}-code-error` : undefined}
          className={`text-center font-mono text-xl tracking-[.3em] ${error ? AUTH_INPUT_ERROR : ""}`}
        />
        {error ? <FieldError id={`${baseId}-code-error`}>{error}</FieldError> : null}
      </AuthField>

      <label className="flex items-start gap-2.5 text-sm text-ink">
        <input
          type="checkbox"
          checked={trustDevice}
          onChange={(event) => setTrustDevice(event.target.checked)}
          className="mt-0.5 size-4 accent-action"
        />
        No volver a pedir el código en este dispositivo durante 30 días
      </label>

      <Button type="submit" variant="primary" disabled={pending}>
        Verificar y entrar
      </Button>

      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" onClick={onBack}>
          Volver
        </Button>
        <Button variant="ghost" disabled={pending} onClick={() => sendCode(true)}>
          Enviar otro código
        </Button>
      </div>

      {info ? (
        <p role="status" className="m-0 text-sm text-success">
          {info}
        </p>
      ) : null}
    </form>
  );
}
