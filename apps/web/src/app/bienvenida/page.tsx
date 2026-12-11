import { connection } from "next/server";
import { Suspense } from "react";
import { OnboardingWizard } from "@/components/auth/onboarding";
import { resolveCheckoutSelection } from "@/components/billing/plans";
import { ListSkeleton } from "@/components/ui/states";
import { isBillingEnabled } from "@/lib/billing/stripe";

export const metadata = { title: "Configura tu cuenta" };

interface BienvenidaPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function BienvenidaPage({ searchParams }: BienvenidaPageProps) {
  return (
    <Suspense fallback={<ListSkeleton rows={5} label="Cargando" />}>
      <BienvenidaContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BienvenidaContent({ searchParams }: BienvenidaPageProps) {
  await connection();
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const { plan, cycle } = resolveCheckoutSelection(first(params.plan), first(params.cycle));
  return <OnboardingWizard checkoutHref={isBillingEnabled() ? `/checkout?plan=${plan.id}&cycle=${cycle}` : null} />;
}
