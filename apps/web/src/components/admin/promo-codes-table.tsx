import Link from "next/link";
import { Chip, type ChipTone } from "@/components/ui/status-chip";
import type { AdminPromoCode } from "@/lib/admin/data";
import { discountLabel, type PromoCode, type PromoCodeStatus } from "@/lib/billing/discounts";
import { AdminTable, formatDay } from "./admin-table";
import { PromoCodeToggle } from "./promo-code-toggle";

const STATUS: Record<PromoCodeStatus, { label: string; tone: ChipTone }> = {
  active: { label: "Activo", tone: "ok" },
  scheduled: { label: "Programado", tone: "info" },
  expired: { label: "Caducado", tone: "neutral" },
  exhausted: { label: "Agotado", tone: "neutral" },
  disabled: { label: "Desactivado", tone: "neutral" },
};

function datesLabel({ startsAt, expiresAt }: PromoCode): string {
  const parts = [
    startsAt && `Desde ${formatDay(startsAt)}`,
    // It expires at midnight: the last day it works is the one before.
    expiresAt && `Hasta ${formatDay(new Date(expiresAt.getTime() - 1000))}`,
  ].filter(Boolean);
  return parts.join(" · ") || "Sin límite";
}

export function PromoCodesTable({ codes }: { codes: AdminPromoCode[] }) {
  return (
    <AdminTable label="Códigos" columns={["Código", "Descuento", "Estado", "Usos", "Fechas", "Para", "Gestión"]}>
      {codes.map(({ promo, status }) => {
        const uses = promo.maxUses === null ? `${promo.uses} · sin límite` : `${promo.uses} de ${promo.maxUses}`;
        return (
          <tr key={promo.id}>
            <td className="whitespace-nowrap font-mono text-[13px] font-semibold text-ink">{promo.code}</td>
            <td>{discountLabel(promo.discount)}</td>
            <td>
              <Chip tone={STATUS[status].tone}>{STATUS[status].label}</Chip>
            </td>
            <td className="whitespace-nowrap">
              {promo.uses > 0 ? (
                <Link
                  href={`/app/admin?${new URLSearchParams({ q: promo.code })}`}
                  aria-label={`${uses}. Ver quién ha usado ${promo.code}`}
                  className="text-link"
                >
                  {uses}
                </Link>
              ) : (
                uses
              )}
            </td>
            <td>{datesLabel(promo)}</td>
            <td>{promo.newCustomersOnly ? "Primera suscripción" : "Todas las cuentas"}</td>
            <td>
              {status !== "expired" && status !== "exhausted" && (
                <PromoCodeToggle id={promo.id} code={promo.code} enabled={promo.enabled} />
              )}
            </td>
          </tr>
        );
      })}
    </AdminTable>
  );
}
