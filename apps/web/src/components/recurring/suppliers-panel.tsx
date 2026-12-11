import { formatEUR } from "@trimestra/core";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import type { SupplierSummary } from "./group";

export function SuppliersPanel({ suppliers }: { suppliers: readonly SupplierSummary[] }) {
  return (
    <Card>
      <CardHeader title="Proveedores" />
      {suppliers.length === 0 ? (
        <div className="border-t border-border px-[18px] pb-[18px]">
          <EmptyState title="Sin proveedores" hint="Los proveedores aparecen al registrar gastos." />
        </div>
      ) : (
        <div className="relative overflow-x-auto pb-2">
          <table className="w-full min-w-[280px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.04em] text-muted">
                <th className="px-[18px] pb-2 font-semibold">Nombre</th>
                <th className="px-2 pb-2 text-right font-semibold">Gastos</th>
                <th className="px-[18px] pb-2 text-right font-semibold">Total año</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier, index) => (
                <tr
                  key={supplier.name}
                  className="rise border-t border-border"
                  style={{ animationDelay: `${(Math.min(index, 8) * 0.03).toFixed(2)}s` }}
                >
                  <td className="px-[18px] py-2">
                    <span className="block font-medium text-ink">{supplier.name}</span>
                    <span className="block text-xs text-muted">{supplier.category}</span>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right text-muted">
                    {supplier.expenseCount}
                  </td>
                  <td className="whitespace-nowrap px-[18px] py-2 text-right font-semibold text-ink">
                    {formatEUR(supplier.yearlyTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
