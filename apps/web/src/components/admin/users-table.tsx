import Link from "next/link";
import { cycleLabel, PLANS } from "@/components/billing/plans";
import { Chip } from "@/components/ui/status-chip";
import type { AdminUser } from "@/lib/admin/data";
import { currentDiscountLabel } from "@/lib/billing/discounts";
import { premiumDurationLabel } from "@/lib/billing/premium";
import { isEnded } from "@/lib/billing/subscription";
import { AdminTable, formatDay } from "./admin-table";
import { SubscriptionStatusChip } from "./subscription-status";

function Plan({ user }: { user: AdminUser }) {
  if (user.premium && isEnded(user.status)) {
    return (
      <span className="flex flex-col items-start gap-1">
        <Chip tone="ok">Premium</Chip>
        <span className="text-[13px] text-muted">Sin pagar, {premiumDurationLabel(user.premium)}</span>
      </span>
    );
  }
  if (!user.status || !user.planId) return <span className="text-muted">Sin plan</span>;
  const ended = isEnded(user.status);
  const discount = ended ? null : currentDiscountLabel(user, new Date());
  return (
    <span className="flex flex-col items-start gap-1">
      <span>
        {PLANS[user.planId].name}
        {user.cycle && ` ${cycleLabel(user.cycle)}`}
      </span>
      <SubscriptionStatusChip status={user.status} />
      {user.premium && <span className="text-[13px] text-muted">Premium {premiumDurationLabel(user.premium)}</span>}
      {user.cancelAtPeriodEnd && !ended && (
        <span className="text-[13px] text-muted">
          No se renovará{user.currentPeriodEnd && ` · acceso hasta el ${formatDay(user.currentPeriodEnd)}`}
        </span>
      )}
      {discount && <span className="text-[13px] text-muted">Descuento: {discount}</span>}
      {user.promoCode && <span className="text-[13px] text-muted">Código {user.promoCode}</span>}
    </span>
  );
}

export function UsersTable({ users }: { users: AdminUser[] }) {
  return (
    <AdminTable
      label="Personas registradas"
      columns={["Persona", "Registro", "Última visita", "Plan", "Facturas", "Clientes", "Gestión"]}
    >
      {users.map((user) => (
        <tr key={user.id}>
          <td>
            <span className="flex flex-col items-start gap-0.5">
              <Link href={`/app/admin/personas/${user.id}`} className="font-medium text-link">
                {user.name || "Sin nombre"}
              </Link>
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
          <td>
            <Link
              href={`/app/admin/personas/${user.id}`}
              aria-label={`Gestionar a ${user.name || user.email}`}
              className="inline-flex min-h-[42px] items-center font-semibold text-link"
            >
              Gestionar
            </Link>
          </td>
        </tr>
      ))}
    </AdminTable>
  );
}
