import { connection } from "next/server";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { ListSkeleton } from "@/components/ui/states";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <AuthShell active="login" title="Bienvenido de nuevo">
      <Suspense fallback={<ListSkeleton rows={3} label="Cargando formulario" />}>
        <LoginContent />
      </Suspense>
    </AuthShell>
  );
}

/** The edition (demo or not) is read per request, not baked in at build time. */
async function LoginContent() {
  await connection();
  return <LoginForm demo={isDemo()} />;
}
