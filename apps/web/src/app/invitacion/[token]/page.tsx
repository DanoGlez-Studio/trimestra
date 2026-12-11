import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { AcceptInvitation } from "@/components/auth/accept-invitation";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { hashInvitationToken, isInvitationToken, normalizeEmail, ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/members/invitations";

export const metadata = { title: "Invitación" };

interface InvitationPageProps {
  params: Promise<{ token: string }>;
}

export default function InvitationPage({ params }: InvitationPageProps) {
  return (
    <AuthShell active="login" title="Te han invitado">
      <Suspense fallback={<ListSkeleton rows={3} label="Cargando la invitación" />}>
        <InvitationContent params={params} />
      </Suspense>
    </AuthShell>
  );
}

async function InvitationContent({ params }: InvitationPageProps) {
  await connection();
  const { token } = await params;
  const [invitation] = isInvitationToken(token)
    ? await db
        .select({
          email: schema.workspaceInvitations.email,
          role: schema.workspaceInvitations.role,
          expiresAt: schema.workspaceInvitations.expiresAt,
          workspace: schema.workspaces.name,
        })
        .from(schema.workspaceInvitations)
        .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.workspaceInvitations.workspaceId))
        .where(eq(schema.workspaceInvitations.tokenHash, hashInvitationToken(token)))
        .limit(1)
    : [];

  if (!invitation || invitation.expiresAt <= new Date()) {
    return (
      <p className="m-0 text-[15px] leading-relaxed text-muted">
        Esta invitación ya no es válida: ha caducado o ya se ha usado. Pide a quien te invitó que te envíe otra.
      </p>
    );
  }

  const session = await auth.api.getSession({ headers: await headers() });
  const here = `/invitacion/${token}`;
  const intro = (
    <p className="m-0 text-[15px] leading-relaxed text-ink">
      <strong>{invitation.workspace}</strong> te da acceso a su cuenta de Trimestra: {ROLE_LABEL[invitation.role].toLowerCase()}.{" "}
      {ROLE_DESCRIPTION[invitation.role]}
    </p>
  );

  if (!session) {
    return (
      <div className="flex flex-col gap-4">
        {intro}
        <p className="m-0 text-sm text-muted">
          Entra o crea tu cuenta con <strong className="text-ink">{invitation.email}</strong>. No tienes que pagar nada: usarás su
          cuenta.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href={`/login?next=${encodeURIComponent(here)}`}>Entrar</ButtonLink>
          <ButtonLink href={`/registro?invitacion=${encodeURIComponent(token)}`} variant="secondary">
            Crear cuenta
          </ButtonLink>
        </div>
      </div>
    );
  }

  const sameEmail = normalizeEmail(session.user.email) === invitation.email;
  return (
    <div className="flex flex-col gap-4">
      {intro}
      {sameEmail ? (
        <AcceptInvitation token={token} />
      ) : (
        <p className="m-0 text-sm text-ink">
          Esta invitación es para <strong>{invitation.email}</strong> y has entrado como {session.user.email}. Sal de tu cuenta y
          entra con la de la invitación.
        </p>
      )}
    </div>
  );
}
