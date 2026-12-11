"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  AUTH_INPUT_ERROR,
  AuthField,
  AuthInput,
  FieldError,
} from "@/components/auth/fields";
import { LoginCodeForm } from "@/components/auth/login-code-form";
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

/** Login form: password or magic link. In the demo both buttons open the demo notice. */
export function LoginForm({ demo }: { demo: boolean }) {
  const baseId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [status, setStatus] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [askCode, setAskCode] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only same-site paths are allowed as the post-login destination.
  const requested = searchParams.get("next");
  const next = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/app";

  async function signInWithPassword() {
    setPending(true);
    setStatus(null);
    const { data, error } = await authClient.signIn.email({ email: email.trim(), password, callbackURL: next });
    setPending(false);
    if (error?.code === "EMAIL_NOT_VERIFIED") {
      setStatus({
        kind: "info",
        text: "Antes de entrar, confirma tu correo: acabamos de enviarte un enlace. Mira también en el correo no deseado.",
      });
      return;
    }
    if (error) {
      setStatus({
        kind: "error",
        text:
          error.status === 429
            ? "Demasiados intentos seguidos. Espera un momento y vuelve a probar."
            : "Email o contraseña incorrectos.",
      });
      return;
    }
    // With two-step verification on there is no session yet, only a pending login.
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setPassword("");
      setAskCode(true);
      return;
    }
    router.push(next);
  }

  async function sendMagicLink() {
    setPending(true);
    setStatus(null);
    const { error } = await authClient.signIn.magicLink({ email: email.trim(), callbackURL: next });
    setPending(false);
    setStatus(
      error
        ? { kind: "error", text: "No hemos podido enviar el enlace. Inténtalo de nuevo." }
        : { kind: "info", text: "Te hemos enviado un enlace para entrar. Caduca en 15 minutos." },
    );
  }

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

  if (askCode) {
    return (
      <LoginCodeForm email={email.trim()} onVerified={() => router.push(next)} onBack={() => setAskCode(false)} />
    );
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

      <Link href="/recuperar" className="self-start text-sm font-medium text-link no-underline">
        He olvidado mi contraseña
      </Link>

      <ValidatedDemoGuard
        demo={demo}
        title="El acceso abrirá pronto"
        message="Las cuentas aún no están disponibles. Abre la demo para recorrer la aplicación con datos de ejemplo."
        onValidate={() => !pending && validateFor("password")}
        onAction={signInWithPassword}
      >
        Entrar
      </ValidatedDemoGuard>

      <ValidatedDemoGuard
        demo={demo}
        title="Este enlace no se enviará"
        message="En la demo no se envían emails. Crea tu cuenta en la versión alojada para recibir un enlace mágico de acceso."
        variant="secondary"
        onValidate={() => !pending && validateFor("magic")}
        onAction={sendMagicLink}
      >
        Enviarme un enlace mágico
      </ValidatedDemoGuard>

      {status ? (
        <p role={status.kind === "error" ? "alert" : "status"} className={`m-0 text-sm ${status.kind === "error" ? "text-danger" : "text-success"}`}>
          {status.text}
        </p>
      ) : null}

      <p className="m-0 text-center text-sm text-muted">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-medium text-link no-underline">
          Crear cuenta
        </Link>
      </p>
    </form>
  );
}
