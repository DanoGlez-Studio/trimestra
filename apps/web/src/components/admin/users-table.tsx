import { cycleLabel, PLANS } from "@/components/billing/plans";
import { Chip, type ChipTone } from "@/components/ui/status-chip";
import type { AdminUser } from "@/lib/admin/data";
import { AdminTable, formatDay } from "./admin-table";

const STATUS: Record<string, { label: string; tone: ChipTone }> = {
  trialing: { label: "En prueba", tone: "info" },
  active: { label: "Activa", tone: "ok" },
  past_due: { label: "Pago fallido", tone: "danger" },
  unpaid: { label: "Impagada", tone: "danger" },
  canceled: { label: "Cancelada", tone: "neutral" },
  incomplete: { label: "Sin completar", tone: "warn" },
  incomplete_expired: { label: "Sin completar", tone: "neutral" },
  paused: { label: "En pausa", tone: "warn" },
};

function Plan({ user }: { user: AdminUser }) {
  if (!user.status || !user.planId) return <span className="text-muted">Sin plan</span>;
  const status = STATUS[user.status] ?? { label: user.status, tone: "neutral" as const };
  return (
    <span className="flex flex-col items-start gap-1">
      <span>
        {PLANS[user.planId].name}
        {user.cycle && ` ${cycleLabel(user.cycle)}`}
      </span>
      <Chip tone={status.tone}>{status.label}</Chip>
      {user.cancelAtPeriodEnd && user.status !== "canceled" && (
        <span className="text-[13px] text-muted">No se renovará</span>
      )}
    </span>
  );
}

export function UsersTable({ users }: { users: AdminUser[] }) {
  return (
    <AdminTable
      label="Personas registradas"
      columns={["Persona", "Registro", "Última visita", "Plan", "Facturas", "Clientes"]}
    >
      {users.map((user) => (
        <tr key={user.id}>
          <td>
            <span className="flex flex-col items-start gap-0.5">
              <span className="font-medium text-ink">{user.name || "Sin nombre"}</span>
              <span className="text-muted">{user.email}</span>
              {!user.emailVerified && <Chip tone="warn">Email sin confirmar</Chip>}
            </span>
          </td>
          <td className="whitespace-nowrap">{formatDay(user.createdAt)}</td>
          <td className="whitespace-nowrap">
            {user.lastVisitAt ? formatDay(user.lastVisitAt) : <span className="text-muted">Sin sesión abierta</span>}
          </td>
          <td>
            <Plan user={user} />
          </td>
          <td>{user.invoices ?? 0}</td>
          <td>{user.clients ?? 0}</td>
        </tr>
      ))}
    </AdminTable>
  );
}
