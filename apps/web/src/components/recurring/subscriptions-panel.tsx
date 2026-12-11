import { formatDate, formatEUR, monthLong } from "@trimestra/core";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Chip } from "@/components/ui/status-chip";
import {
  cadenceLabel,
  monthInitial,
  type MonthReceiptStatus,
  type RecurringSubscription,
} from "./group";

const MONTH_STATUS_LABEL: Record<MonthReceiptStatus, string> = {
  ok: "factura subida",
  missing: "falta la factura",
  none: "sin cargo",
};

function MonthBar({ status, monthIndex }: { status: MonthReceiptStatus; monthIndex: number }) {
  const title = `${monthLong(monthIndex)}: ${MONTH_STATUS_LABEL[status]}`;
  if (status === "ok") {
    return (
      <span
        title={title}
        className="h-[18px] rounded-sm bg-brand"
        aria-hidden="true"
      />
    );
  }
  if (status === "missing") {
    return (
      <span
        title={title}
        className="h-[18px] rounded-sm bg-warning"
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      title={title}
      className="h-[18px] rounded-sm border border-border-strong bg-transparent"
      aria-hidden="true"
    />
  );
}

function subscriptionAria(sub: RecurringSubscription): string {
  if (sub.missingReceiptThisMonth) {
    return `${sub.supplier}: falta la factura del mes actual`;
  }
  return `${sub.supplier}: facturas al día`;
}

/*
 * The columns depend on the width of the card, not of the window: it shares the
 * row with the suppliers, so a wide window can still leave it narrow.
 */
export function SubscriptionsPanel({
  year,
  subscriptions,
  monthlyTotal,
}: {
  year: number;
  subscriptions: readonly RecurringSubscription[];
  monthlyTotal: number;
}) {
  return (
    <Card className="@container min-w-0 flex-[1_1_640px]">
      <CardHeader
        title={`Suscripciones · ${year}`}
        action={
          <span className="flex flex-wrap items-center gap-3.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 bg-brand" aria-hidden="true" />
              Factura subida
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 bg-warning" aria-hidden="true" />
              Falta
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 border border-border-strong" aria-hidden="true" />
              Sin cargo
            </span>
          </span>
        }
      />

      {subscriptions.length === 0 ? (
        <div className="border-t border-border px-[18px] py-4">
          <EmptyState
            title="No hay gastos recurrentes"
            hint="Marca un gasto como mensual o anual para verlo aquí."
          />
        </div>
      ) : (
        <>
          <ul className="list-none p-0">
            {subscriptions.map((sub, index) => (
              <li
                key={sub.supplier}
                className="rise grid grid-cols-2 items-center gap-x-3.5 gap-y-3 border-t border-border px-[18px] py-3.5 text-sm @min-[660px]:grid-cols-[minmax(140px,1.4fr)_80px_100px_minmax(110px,1fr)_minmax(110px,1fr)] @min-[900px]:grid-cols-[minmax(140px,1.2fr)_90px_100px_minmax(120px,0.9fr)_minmax(120px,0.9fr)_minmax(200px,1.6fr)]"
                style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
              >
                <span className="col-span-2 flex min-w-0 flex-col gap-0.5 @min-[660px]:col-span-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="font-semibold text-ink">{sub.supplier}</strong>
                    {sub.missingReceiptThisMonth && <Chip tone="warn">Falta factura</Chip>}
                  </span>
                  <span className="text-xs text-muted">{sub.category}</span>
                </span>

                <span className="text-muted">{cadenceLabel(sub.cadence)}</span>

                <span className="text-right font-semibold text-ink">
                  {formatEUR(sub.usualAmount)}
                </span>

                <span className="flex flex-col gap-0.5 text-xs text-muted @min-[660px]:text-[13px]">
                  <span className="uppercase tracking-[0.04em]">Último cargo</span>
                  <span className="text-ink">{formatDate(sub.lastChargeDate)}</span>
                </span>

                <span className="flex flex-col gap-0.5 text-xs text-muted @min-[660px]:text-[13px]">
                  <span className="uppercase tracking-[0.04em]">Próximo</span>
                  <span className="text-ink">{formatDate(sub.nextExpectedDate)}</span>
                </span>

                <span
                  role="img"
                  className="col-span-2 grid grid-cols-12 gap-1 @min-[660px]:col-span-5 @min-[900px]:col-span-1"
                  aria-label={subscriptionAria(sub)}
                >
                  {sub.months.map((status, monthIndex) => (
                    <MonthBar key={monthIndex} status={status} monthIndex={monthIndex} />
                  ))}
                </span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 gap-x-3.5 border-t border-border px-[18px] pb-3.5 pt-2 text-[11px] text-muted @min-[900px]:grid-cols-[minmax(140px,1.2fr)_90px_100px_minmax(120px,0.9fr)_minmax(120px,0.9fr)_minmax(200px,1.6fr)]">
            <span className="hidden @min-[900px]:col-span-5 @min-[900px]:block" />
            <span className="grid grid-cols-12 gap-1 text-center">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i}>{monthInitial(i)}</span>
              ))}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-[18px] py-3 text-[13px] text-muted">
            <span>
              {subscriptions.length}{" "}
              {subscriptions.length === 1 ? "suscripción" : "suscripciones"}
            </span>
            <span>
              Total mensual ·{" "}
              <strong className="font-semibold text-ink">{formatEUR(monthlyTotal)}</strong>
            </span>
          </div>
        </>
      )}
    </Card>
  );
}
