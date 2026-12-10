import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { ExpenseForm, expenseToFormInitial } from "@/components/expenses/expense-form";
import { getAvailableCategories } from "@/components/expenses/filters";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { getExpenses } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Editar gasto" };

interface EditExpensePageProps {
  params: Promise<{ id: string }>;
}

export default function EditExpensePage({ params }: EditExpensePageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Editar gasto" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={4} label="Cargando gasto" />
          </main>
        </>
      }
    >
      <EditExpenseContent params={params} />
    </Suspense>
  );
}

async function EditExpenseContent({ params }: EditExpensePageProps) {
  const [{ id }, expenses] = await Promise.all([params, getExpenses()]);
  const expense = expenses.find((item) => item.id === id);
  if (!expense) notFound();

  const categories = getAvailableCategories(expenses);
  const formCategories =
    categories.length > 0
      ? categories
      : expense.category
        ? [expense.category]
        : ["Otros"];
  const demo = isDemo();

  return (
    <>
      <PageHeader
        title="Editar gasto"
        subtitle={expense.supplier}
        actions={
          <ButtonLink href="/app/gastos" variant="secondary">
            ← Gastos
          </ButtonLink>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <ExpenseForm
          categories={formCategories}
          initial={expenseToFormInitial(expense)}
          demo={demo}
          expenseId={expense.id}
          cancelHref="/app/gastos"
          submitLabel="Guardar cambios"
        />
      </main>
    </>
  );
}
