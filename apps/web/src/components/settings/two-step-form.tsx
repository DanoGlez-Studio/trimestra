"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cleanLoginCode, LOGIN_CODE_LENGTH, loginCodeError } from "@/lib/login-code";
import { Field, TextInput } from "./field";

type Step = "idle" | "code" | "password";

/**
 * Turns two-step verification on and off. Turning it on asks for a code first:
 * it proves that the emails arrive, so nobody locks themselves out.
 */
export function TwoStepForm({ email, enabled }: { email: string; enabled: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("idle");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function goTo(next: Step, message: string | null = null) {
    setStep(next);
    setCode("");
    setPassword("");
    setError(null);
    setInfo(message);
  }

  async function sendCode() {
    setPending(true);
    setError(null);
    const { error } = await authClient.twoFactor.sendOtp();
    setPending(false);
    if (error) setError(loginCodeError(error));
    else goTo("code", `Te hemos enviado un código a ${email}. Caduca en 10 minutos.`);
  }

  async function turnOn(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (code.length !== LOGIN_CODE_LENGTH) {
      setError(`Escribe las ${LOGIN_CODE_LENGTH} cifras del código.`);
      return;
    }
    setPending(true);
    setError(null);
    const { error } = await authClient.twoFactor.verifyOtp({ code });
    setPending(false);
    if (error) {
      setCode("");
      setError(loginCodeError(error));
      return;
    }
    goTo("idle", "Verificación en dos pasos activada.");
    router.refresh();
  }

  async function turnOff(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (!password) {
      setError("Escribe tu contraseña.");
      return;
    }
    setPending(true);
    setError(null);
    const { error } = await authClient.twoFactor.disable({ password });
    setPending(false);
    if (error) {
      setError(error.code === "INVALID_PASSWORD" ? "La contraseña no es correcta." : loginCodeError(error));
      return;
    }
    goTo("idle", "Verificación en dos pasos desactivada.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-surface-muted p-4">
        <p className="m-0 text-sm text-muted">
          <strong className="block font-semibold text-ink">{enabled ? "Activada" : "Desactivada"}</strong>
          <span className="break-words">Los códigos llegan a {email}</span>
        </p>
        {step === "idle" ? (
          enabled ? (
            <Button variant="secondary" onClick={() => goTo("password")}>
              Desactivar
            </Button>
          ) : (
            <Button variant="primary" disabled={pending} onClick={sendCode}>
              Activar
            </Button>
          )
        ) : null}
      </div>

      {info ? (
        <p role="status" className="m-0 text-sm text-success">
          {info}
        </p>
      ) : null}
      {step === "idle" && error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}

      {step === "code" ? (
        <form className="flex max-w-sm flex-col gap-3.5" onSubmit={turnOn} noValidate>
          <Field label="Código de verificación" error={error ?? undefined}>
            <TextInput
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              value={code}
              onChange={(event) => setCode(cleanLoginCode(event.target.value))}
              className="font-mono tracking-[.2em]"
              invalid={Boolean(error)}
            />
          </Field>
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" variant="primary" disabled={pending}>
              Confirmar y activar
            </Button>
            <Button variant="secondary" onClick={() => goTo("idle")}>
              Cancelar
            </Button>
            <Button variant="ghost" disabled={pending} onClick={sendCode}>
              Enviar otro código
            </Button>
          </div>
        </form>
      ) : null}

      {step === "password" ? (
        <form className="flex max-w-sm flex-col gap-3.5" onSubmit={turnOff} noValidate>
          <Field label="Escribe tu contraseña para desactivarla" error={error ?? undefined}>
            <TextInput
              name="password"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              invalid={Boolean(error)}
            />
          </Field>
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" variant="danger" disabled={pending}>
              Desactivar
            </Button>
            <Button variant="secondary" onClick={() => goTo("idle")}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : null}

      <p className="m-0 text-[13px] leading-relaxed text-muted">
        Si entras con un enlace mágico no te pediremos el código: el enlace ya llega a ese mismo email.
      </p>
    </div>
  );
}
