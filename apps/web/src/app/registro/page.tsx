import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { ListSkeleton } from "@/components/ui/states";
import { resolveCheckoutSelection } from "@/components/billing/plans";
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
  const demo = isDemo();
  // Keep the chosen plan through the onboarding, up to the checkout.
  const { plan: selected, cycle } = resolveCheckoutSelection(plan, Array.isArray(params.cycle) ? params.cycle[0] : params.cycle);
  // Names the plan they will really get, which may not be the one in the link.
  const planLabel = plan ? selected.name : null;
  const nextHref = `/bienvenida?plan=${selected.id}&cycle=${cycle}`;

  return (
    <AuthShell active="registro" title="Crea tu cuenta">
      <RegisterForm demo={demo} planLabel={planLabel} nextHref={nextHref} />
    </AuthShell>
  );
}
