import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { resolveCheckoutSelection } from "@/components/billing/plans";
import { areSignupsClosed, isDemo } from "@/lib/mode";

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
  if (!demo && areSignupsClosed()) {
    return (
      <AuthShell active="registro" title="El registro está cerrado por ahora">
        <div className="flex flex-col gap-[18px]">
          <p className="m-0 text-[15px] leading-relaxed text-muted">
            Estamos terminando de prepararlo todo y abriremos pronto. Mientras tanto, puedes recorrer la demo con
            datos de ejemplo. Si ya tienes cuenta, entra como siempre.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <ButtonLink href="https://trimestra-demo.danoglez.dev/app">Abrir la demo</ButtonLink>
            <ButtonLink href="/login" variant="secondary">
              Entrar
            </ButtonLink>
          </div>
        </div>
      </AuthShell>
    );
  }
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
