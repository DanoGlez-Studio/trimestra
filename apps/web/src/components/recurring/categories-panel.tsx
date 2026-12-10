import { formatEUR } from "@trimestra/core";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import type { CategorySummary } from "./group";

export function CategoriesPanel({
  categories,
  demo,
}: {
  categories: readonly CategorySummary[];
  demo: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title="Categorías"
        action={
          <DemoGuardButton
            demo={demo}
            variant="ghost"
            className="min-h-0 px-0 py-0 text-[13px]"
            title="Las categorías no se editarán"
            message="En la demo no se guardan cambios. Crea tu cuenta para organizar tus categorías de gasto."
          >
            Editar categorías
          </DemoGuardButton>
        }
      />
      {categories.length === 0 ? (
        <div className="border-t border-border px-[18px] pb-[18px]">
          <EmptyState title="Sin categorías" hint="Las categorías se crean al registrar gastos." />
        </div>
      ) : (
        <ul className="flex list-none flex-wrap gap-2 px-[18px] pb-[18px] pt-1">
          {categories.map((category) => (
            <li
              key={category.name}
              className="rounded border border-border-strong px-2.5 py-1.5 text-[13px] text-ink"
            >
              <span className="font-medium">{category.name}</span>
              <span className="ml-2 text-muted">{formatEUR(category.yearlyTotal)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
