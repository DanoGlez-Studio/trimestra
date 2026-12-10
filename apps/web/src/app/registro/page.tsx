import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { resolvePlanLabel } from "@/components/auth/plans";
import { RegisterForm } from "@/components/auth/register-form";
import { ListSkeleton } from "@/components/ui/states";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Crear cuenta" };

interface RegistroPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function RegistroPage({ searchParams }: RegistroPageProps) {
  return (
    <Suspense
      fallback={
        <AuthShell active="registro" title="Crea tu cuenta">
          <ListSkeleton rows={5} label="Cargando formulario" />
        </AuthShell>
      }
    >
      <RegistroContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RegistroContent({ searchParams }: RegistroPageProps) {
  const params = await searchParams;
  const raw = params.plan;
  const plan = Array.isArray(raw) ? raw[0] : raw;
  const planLabel = resolvePlanLabel(plan);
  const demo = isDemo();

  return (
    <AuthShell active="registro" title="Crea tu cuenta">
      <RegisterForm demo={demo} planLabel={planLabel} />
    </AuthShell>
  );
}
