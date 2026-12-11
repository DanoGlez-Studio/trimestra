import { formatDate, formatEUR } from "@trimestra/core";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Chip } from "@/components/ui/status-chip";
import type { Expense } from "@/lib/data";
import { ExpenseRowActions } from "./expense-row-actions";

const RECURRING_LABEL: Record<NonNullable<Expense["recurring"]>, string> = {
  monthly: "Mensual",
  yearly: "Anual",
};

export function ExpenseTable({
  expenses,
  totalCount,
  hasFilters,
  demo,
}: {
  expenses: readonly Expense[];
  totalCount: number;
  hasFilters: boolean;
  demo: boolean;
}) {
  if (expenses.length === 0) {
    if (hasFilters) {
      return (
        <EmptyState
          title="No hay gastos con estos filtros"
          hint="Prueba a cambiar el trimestre, la categoría o el texto de búsqueda."
          actions={
            <ButtonLink href="/app/gastos" variant="secondary">
              Limpiar filtros
            </ButtonLink>
          }
        />
      );
    }
    return (
      <EmptyState
        title="Aún no tienes gastos"
        hint="Sube el PDF o la foto de un ticket para registrar tu primer gasto."
        actions={<ButtonLink href="/app/gastos/nuevo">Nuevo gasto</ButtonLink>}
      />
    );
  }

  return (
    <Card>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.04em] text-muted">
              <th className="py-3 pl-4 pr-2 font-semibold">Fecha</th>
              <th className="px-2 py-3 font-semibold">Proveedor</th>
              <th className="px-2 py-3 font-semibold">Categoría</th>
              <th className="px-2 py-3 text-right font-semibold">Base</th>
              <th className="px-2 py-3 text-right font-semibold">Impuesto</th>
              <th className="px-2 py-3 text-right font-semibold">Total</th>
              <th className="px-2 py-3 font-semibold">Estado</th>
              <th className="py-3 pl-2 pr-4 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense, index) => {
              const total = expense.base + expense.tax;
              return (
                <tr
                  key={expense.id}
                  className="rise row-hover border-t border-border"
                  style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
                >
                  <td className="whitespace-nowrap py-3 pl-4 pr-2 text-ink">{formatDate(expense.date)}</td>
                  <td className="px-2 py-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-ink">{expense.supplier}</span>
                      {expense.recurring && (
                        <span className="text-xs text-muted">
                          Recurrente · {RECURRING_LABEL[expense.recurring]}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-3 text-muted">{expense.category}</td>
                  <td className="whitespace-nowrap px-2 py-3 text-right text-ink">
                    {formatEUR(expense.base)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3 text-right text-muted">
                    {expense.tax > 0 ? formatEUR(expense.tax) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-ink">
                    {formatEUR(total)}
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chip tone={expense.deductible ? "ok" : "neutral"}>
                        {expense.deductible ? "Deducible" : "No deducible"}
                      </Chip>
                      {expense.missingReceipt && <Chip tone="warn">Falta factura</Chip>}
                    </div>
                  </td>
                  <td className="py-3 pl-2 pr-4 text-right">
                    <ExpenseRowActions expense={expense} demo={demo} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[13px] text-muted">
        <span>
          Mostrando {expenses.length} {expenses.length === 1 ? "gasto" : "gastos"}
          {expenses.length !== totalCount ? ` de ${totalCount}` : ""}
        </span>
      </div>
    </Card>
  );
}
