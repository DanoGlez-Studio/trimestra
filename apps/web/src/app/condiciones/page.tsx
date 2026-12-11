import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { acceptTerms } from "@/lib/actions/legal";
import { auth } from "@/lib/auth";
import { getLegalOwner } from "@/lib/legal/owner";
import { safeNext } from "@/lib/legal/text";

export const metadata = { title: "Condiciones de uso" };

interface CondicionesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Asked once per version of the terms, after the email address is confirmed. */
export default function CondicionesPage({ searchParams }: CondicionesPageProps) {
  return (
    <AuthShell active={null} title="Antes de empezar">
      <Suspense fallback={<ListSkeleton rows={3} label="Cargando" />}>
        <CondicionesContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

const LINK = "font-medium text-link underline";

async function CondicionesContent({ searchParams }: CondicionesPageProps) {
  const [session, params] = await Promise.all([auth.api.getSession({ headers: await headers() }), searchParams]);
  if (!session) redirect("/login");
  const owner = getLegalOwner();
  const next = safeNext(params.next);
  if (!owner) redirect(next);

  return (
    <form action={acceptTerms} className="flex flex-col gap-[18px] text-[15px] leading-relaxed text-ink">
      <input type="hidden" name="next" value={next} />
      <p className="m-0 text-muted">Lee y acepta las condiciones para usar tu cuenta.</p>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="accept" required className="mt-1 size-[18px] shrink-0" />
        <span>
          Acepto los{" "}
          <Link href="/legal/terminos" target="_blank" className={LINK}>
            Términos y condiciones
          </Link>{" "}
          y el{" "}
          <Link href="/legal/encargo-de-tratamiento" target="_blank" className={LINK}>
            encargo de tratamiento de datos
          </Link>
          , y uso Trimestra para mi actividad profesional.
        </span>
      </label>
      <p className="m-0 text-sm text-muted">
        Responsable de tus datos: {owner.name}. Los usamos para prestarte el servicio. Puedes acceder a ellos,
        corregirlos o borrarlos, entre otros derechos. Más información en la{" "}
        <Link href="/legal/privacidad" target="_blank" className={LINK}>
          Política de privacidad
        </Link>
        .
      </p>
      {params.error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          Marca la casilla para continuar.
        </p>
      ) : null}
      <Button type="submit">Aceptar y continuar</Button>
    </form>
  );
}
