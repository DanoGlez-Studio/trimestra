import { connection } from "next/server";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RequestResetForm } from "@/components/auth/password-forms";
import { ListSkeleton } from "@/components/ui/states";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Recuperar contraseña" };

export default function RecuperarPage() {
  return (
    <AuthShell active={null} title="Recupera tu contraseña">
      <Suspense fallback={<ListSkeleton rows={2} label="Cargando formulario" />}>
        <RecuperarContent />
      </Suspense>
    </AuthShell>
  );
}

async function RecuperarContent() {
  await connection();
  return <RequestResetForm demo={isDemo()} />;
}
