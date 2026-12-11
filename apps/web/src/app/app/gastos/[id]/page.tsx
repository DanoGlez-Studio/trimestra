import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { ExpenseForm } from "@/components/expenses/expense-form";
import { expenseToFormInitial } from "@/components/expenses/form-initial";
import { getAvailableCategories } from "@/components/expenses/filters";
import { ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";
import { ExpenseReceiptPanel } from "@/components/receipts/expense-receipt-panel";
import { getBillingAccess } from "@/lib/billing/access";
import { getExpenses } from "@/lib/data";
import { hasReceipt } from "@/lib/receipts/store";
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
  const [{ id }, expenses, access] = await Promise.all([params, getExpenses(), getBillingAccess()]);
  const expense = expenses.find((item) => item.id === id);
  if (!expense) notFound();

  const categories = getAvailableCategories(expenses);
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
      <main className="flex flex-wrap items-start gap-[18px] px-7 py-6 max-sm:px-4">
        <div className="min-w-0 flex-[2_1_480px]">
          <ExpenseForm
            categories={categories}
            initial={expenseToFormInitial(expense)}
            demo={demo}
            expenseId={expense.id}
            cancelHref="/app/gastos"
            submitLabel="Guardar cambios"
          />
        </div>
        {!demo ? <ExpenseReceiptPanel expenseId={expense.id} hasReceipt={await hasReceipt(expense.id)} available={access.hasPro} /> : null}
      </main>
    </>
  );
}
