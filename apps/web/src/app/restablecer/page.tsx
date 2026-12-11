import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { NewPasswordForm } from "@/components/auth/password-forms";
import { ListSkeleton } from "@/components/ui/states";

export const metadata = { title: "Nueva contraseña", referrer: "no-referrer" as const };

interface RestablecerPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Destination of the emailed link: `?token=…`, or `?error=…` when it is no longer valid. */
export default function RestablecerPage({ searchParams }: RestablecerPageProps) {
  return (
    <AuthShell active={null} title="Crea una contraseña nueva">
      <Suspense fallback={<ListSkeleton rows={2} label="Cargando formulario" />}>
        <RestablecerContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function RestablecerContent({ searchParams }: RestablecerPageProps) {
  const { token } = await searchParams;
  return <NewPasswordForm token={typeof token === "string" ? token : null} />;
}
