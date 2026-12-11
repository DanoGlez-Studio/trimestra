import { formatEUR } from "@trimestra/core";
import { PageHeader } from "@/components/app/page-header";
import { deductibleByDefaultFor } from "@trimestra/core";
import { ExpenseForm } from "@/components/expenses/expense-form";
import { ExpenseQuickAdd, type ExpenseSuggestion } from "@/components/expenses/expense-quick-add";
import { getAvailableCategories } from "@/components/expenses/filters";
import { ButtonLink } from "@/components/ui/button";
import { getExpenses, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Nuevo gasto" };

const BACK = (
  <ButtonLink href="/app/gastos" variant="secondary">
    ← Gastos
  </ButtonLink>
);

function eurosWithoutSymbol(cents: number): string {
  return formatEUR(cents, { symbol: false });
}

export default async function NewExpensePage() {
  const expenses = await getExpenses();
  const today = getToday();
  const categories = getAvailableCategories(expenses);
  const demo = isDemo();

  // Tickets are neither read nor stored yet: only the demo shows how it will work,
  // with the data of a sample expense. Real accounts type the data in.
  if (!demo) {
    const category = categories[0] ?? "Otros";
    return (
      <>
        <PageHeader title="Nuevo gasto" subtitle="Escribe los datos del ticket o la factura" actions={BACK} />
        <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
          <ExpenseForm
            categories={categories}
            initial={{
              supplier: "",
              date: today,
              base: "",
              tax: "",
              category,
              deductible: deductibleByDefaultFor(category),
              recurring: "",
            }}
            demo={demo}
            cancelHref="/app/gastos"
          />
        </main>
      </>
    );
  }

  const suggestionSeed =
    expenses.find((e) => e.category === "Equipos informáticos") ??
    expenses.find((e) => e.deductible) ??
    expenses[0];

  const suggestion: ExpenseSuggestion = suggestionSeed
    ? {
        supplier: suggestionSeed.supplier,
        date: suggestionSeed.date,
        base: eurosWithoutSymbol(suggestionSeed.base),
        tax: eurosWithoutSymbol(suggestionSeed.tax),
        category: suggestionSeed.category,
        deductible: suggestionSeed.deductible,
      }
    : {
        supplier: "Proveedor de ejemplo",
        date: today,
        base: "0,00",
        tax: "0,00",
        category: categories[0] ?? "Otros",
        deductible: deductibleByDefaultFor(categories[0] ?? "Otros"),
      };

  return (
    <>
      <PageHeader
        title="Nuevo gasto"
        subtitle="Sube el ticket y confirma los datos propuestos"
        actions={BACK}
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <ExpenseQuickAdd categories={categories} suggestion={suggestion} demo={demo} />
      </main>
    </>
  );
}
