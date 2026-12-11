import { formatEUR } from "@trimestra/core";
import { InstallationsTable } from "@/components/admin/installations-table";
import { UsersTable } from "@/components/admin/users-table";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader, StatCard } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin/access";
import { ACTIVE_DAYS, getAdminInstallations, getAdminStats, getAdminUsers, USERS_LIMIT } from "@/lib/admin/data";

export const metadata = { title: "Administración", robots: { index: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireAdmin();
  const { q } = await searchParams;
  const search = (typeof q === "string" ? q : "").trim().slice(0, 100);
  const [stats, users, installations] = await Promise.all([
    getAdminStats(),
    getAdminUsers(search),
    getAdminInstallations(),
  ]);
  const { active, trialing, pastDue, monthlyCents } = stats.subscriptions;

  return (
    <>
      <PageHeader title="Administración" subtitle="Solo lo ves tú: quién usa Trimestra y dónde está instalado" />
      <main className="flex flex-col gap-5 px-7 py-6 max-sm:px-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
          <StatCard label="Personas registradas" value={stats.users} footer={`${stats.newUsers} en los últimos 30 días`} />
          <StatCard
            label="Suscripciones activas"
            value={active}
            footer={`${trialing} en prueba · ${pastDue} con pago fallido`}
          />
          <StatCard label="Ingresos al mes" value={formatEUR(monthlyCents)} footer="A precio de tarifa, sin las pruebas" />
          <StatCard
            label="Instalaciones self-hosted activas"
            value={stats.activeInstallations}
            footer={`${stats.installations} en total · activas en los últimos ${ACTIVE_DAYS} días`}
          />
        </div>

        <Card>
          <CardHeader
            title="Personas registradas"
            action={
              <form role="search" className="flex items-center gap-2">
                <input
                  type="search"
                  name="q"
                  defaultValue={search}
                  aria-label="Buscar por nombre o email"
                  placeholder="Nombre o email"
                  className="min-h-[42px] rounded border border-border bg-transparent px-3 text-sm text-ink"
                />
                <button type="submit" className="min-h-[42px] rounded border border-border px-4 text-sm font-semibold">
                  Buscar
                </button>
              </form>
            }
          />
          {users.length > 0 ? (
            <UsersTable users={users} />
          ) : (
            <p className="m-0 border-t border-border px-[18px] py-4 text-sm text-muted">
              {search ? "Nadie coincide con esa búsqueda." : "Todavía no se ha registrado nadie."}
            </p>
          )}
          {users.length === USERS_LIMIT && (
            <p className="m-0 border-t border-border px-[18px] py-3 text-[13px] text-muted">
              Se muestran los {USERS_LIMIT} registros más recientes. Usa el buscador para encontrar a los demás.
            </p>
          )}
        </Card>

        <Card>
          <CardHeader title="Instalaciones self-hosted" />
          <p className="m-0 px-[18px] pb-4 text-sm text-muted">
            Cada instalación avisa una vez al día de forma anónima: no sabemos de quién es. Las que desactivan la
            telemetría no aparecen.
          </p>
          {installations.length > 0 ? (
            <InstallationsTable installations={installations} />
          ) : (
            <p className="m-0 border-t border-border px-[18px] py-4 text-sm text-muted">
              Todavía no ha avisado ninguna instalación.
            </p>
          )}
        </Card>
      </main>
    </>
  );
}
