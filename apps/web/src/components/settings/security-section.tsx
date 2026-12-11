import { and, eq, isNotNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";
import { TwoStepForm } from "./two-step-form";

/** Two-step verification of the signed-in person, not of the whole workspace. */
export async function SecuritySection({ demo }: { demo: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="m-0 text-xl font-semibold text-ink">Verificación en dos pasos</h2>
      <p className="m-0 text-sm leading-relaxed text-muted">
        Al entrar con tu contraseña te pediremos también un código que enviamos a tu email. Así, aunque alguien
        averigüe tu contraseña, no podrá entrar en tu cuenta.
      </p>
      {demo ? (
        <div>
          <DemoGuardButton
            demo
            variant="primary"
            title="No se enviará ningún código"
            message="En la demo no hay cuentas ni se envían emails. Crea tu cuenta para protegerla con la verificación en dos pasos."
          >
            Activar
          </DemoGuardButton>
        </div>
      ) : (
        <AccountTwoStep />
      )}
    </div>
  );
}

async function AccountTwoStep() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const { id, email, twoFactorEnabled } = session.user;

  const [credential] = await db
    .select({ id: schema.account.id })
    .from(schema.account)
    .where(
      and(
        eq(schema.account.userId, id),
        eq(schema.account.providerId, "credential"),
        isNotNull(schema.account.password),
      ),
    )
    .limit(1);

  if (!credential) {
    return (
      <Notice>
        Tu cuenta no tiene contraseña: siempre entras con un enlace que llega a tu email, así que no hace falta un
        segundo paso. Si prefieres usar contraseña, créala con «He olvidado mi contraseña» en la pantalla de entrar.
      </Notice>
    );
  }
  // Without SMTP the codes only reach the server log: turning this on would lock the person out.
  if (!twoFactorEnabled && !isEmailConfigured() && process.env.NODE_ENV === "production") {
    return (
      <Notice>
        Para activarla, esta instalación necesita poder enviar emails. Pide a quien la administra que configure el
        correo (SMTP).
      </Notice>
    );
  }
  return <TwoStepForm email={email} enabled={Boolean(twoFactorEnabled)} />;
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 rounded border border-border bg-surface-muted p-4 text-sm leading-relaxed text-ink">
      {children}
    </p>
  );
}
