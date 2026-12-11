import { PageHeader } from "@/components/app/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Deadlines, type DeadlineItem } from "@/components/dashboard/deadlines";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { MonthChart } from "@/components/dashboard/month-chart";
import { PendingInvoices } from "@/components/dashboard/pending-invoices";
import { QuarterCard } from "@/components/dashboard/quarter-card";
import { getExpenses, getInvoices, getProfile, getToday } from "@/lib/data";
import {
  estimateIndirectTaxes,
  filingDeadline,
  formatEUR,
  formatLongDate,
  INCOME_TAX_MODEL,
  monthLong,
  monthShort,
  parseISODate,
  quarterOf,
  summarizeQuarter,
} from "@trimestra/core";

export const metadata = { title: "Inicio" };

const PENDING_STATUSES = new Set(["issued", "partially_paid", "overdue"]);

export default async function DashboardPage() {
  const [profile, invoices, expenses] = await Promise.all([getProfile(), getInvoices(), getExpenses()]);
  const today = getToday();
  const todayDate = parseISODate(today);
  const year = todayDate.getUTCFullYear();
  const monthIndex = todayDate.getUTCMonth();
  const quarter = quarterOf(today);
  const firstName = profile.name.split(/\s+/)[0] ?? profile.name;

  const activeInvoices = invoices.filter(
    (inv) => inv.displayStatus !== "draft" && inv.displayStatus !== "void",
  );

  const monthIncome = sumByMonth(activeInvoices, expenses, year, monthIndex);
  const yearIncome = sumYear(activeInvoices, expenses, year);

  const monthlyBars = Array.from({ length: 12 }, (_, m) => sumByMonth(activeInvoices, expenses, year, m));

  const quarterSummary = summarizeQuarter(
    quarter,
    activeInvoices.map((inv) => ({
      date: inv.date,
      base: inv.totals.base,
      tax: inv.totals.tax,
      irpf: inv.totals.irpf,
      void: inv.displayStatus === "void",
    })),
    expenses.map((e) => ({
      date: e.date,
      base: e.base,
      tax: e.tax,
      deductible: e.deductible,
    })),
  );

  const indirectTaxes = estimateIndirectTaxes(
    quarter,
    activeInvoices.map((inv) => ({ date: inv.date, taxRateId: inv.taxRateId, tax: inv.totals.tax })),
    expenses,
    profile.region,
  );

  const pending = invoices.filter((inv) => inv.due > 0 && PENDING_STATUSES.has(inv.displayStatus));
  const totalDue = pending.reduce((sum, inv) => sum + inv.due, 0);

  const deadlineIso = filingDeadline(quarter);
  const deadlineDate = parseISODate(deadlineIso);
  const deadlineDay = String(deadlineDate.getUTCDate());
  const deadlineMon = monthShort(deadlineDate.getUTCMonth());

  const deadlines: DeadlineItem[] = [
    {
      day: deadlineDay,
      month: deadlineMon,
      title: `Modelo ${INCOME_TAX_MODEL} · IRPF del T${quarter.quarter}`,
      subtitle: `Estimado ${formatEUR(quarterSummary.incomeTaxPrepayment)}`,
      tone: "danger",
      sortKey: deadlineIso,
    },
    ...indirectTaxes.map(
      ({ model, tax, result }): DeadlineItem => ({
        day: deadlineDay,
        month: deadlineMon,
        title: `Modelo ${model} · ${tax} del T${quarter.quarter}`,
        subtitle: `Estimado ${formatEUR(result)}`,
        tone: "danger",
        sortKey: deadlineIso,
      }),
    ),
  ];

  for (const expense of expenses.filter((e) => e.missingReceipt)) {
    const d = parseISODate(expense.date);
    deadlines.push({
      day: String(d.getUTCDate()),
      month: monthShort(d.getUTCMonth()),
      title: `Falta la factura de ${expense.supplier} de ${monthLong(d.getUTCMonth())}`,
      subtitle: expense.recurring
        ? `Gasto recurrente · súbela para que cuente en el T${quarter.quarter}`
        : "Súbela para que cuente en el trimestre",
      tone: "warning",
      sortKey: expense.date,
    });
  }

  deadlines.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  return (
    <>
      <PageHeader title={`Hola, ${firstName}`} subtitle={`${formatLongDate(today)} · T${quarter.quarter} en curso`} />
      <main className="flex flex-col gap-5 px-7 py-6 pb-10 max-sm:px-4">
        {/* On phones these live in "Crear", in the navigation bar. */}
        <div className="flex flex-wrap gap-2.5 max-md:hidden">
          <ButtonLink href="/app/facturas/nueva" variant="primary">
            Nueva factura
          </ButtonLink>
          <ButtonLink href="/app/gastos/nuevo" variant="secondary">
            Nuevo gasto
          </ButtonLink>
          <ButtonLink href="/app/presupuestos/nuevo" variant="secondary">
            Nuevo presupuesto
          </ButtonLink>
        </div>

        <KpiCards
          monthLabel={monthLong(monthIndex)}
          year={year}
          kpis={[
            {
              label: "Ingresos",
              monthCents: monthIncome.income,
              yearCents: yearIncome.income,
              delay: "0.05s",
            },
            {
              label: "Gastos",
              monthCents: monthIncome.expenses,
              yearCents: yearIncome.expenses,
              delay: "0.1s",
            },
            {
              label: "Beneficio",
              monthCents: monthIncome.income - monthIncome.expenses,
              yearCents: yearIncome.income - yearIncome.expenses,
              delay: "0.15s",
            },
          ]}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <MonthChart year={year} months={monthlyBars} />
          <QuarterCard
            summary={quarterSummary}
            indirectTaxes={indirectTaxes}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PendingInvoices
            totalDue={totalDue}
            invoices={pending.map((inv) => ({
              id: inv.id,
              number: inv.number,
              clientName: inv.client.name,
              displayStatus: inv.displayStatus,
              due: inv.due,
            }))}
          />
          <Deadlines items={deadlines} />
        </div>
      </main>
    </>
  );
}

function sumByMonth(
  invoices: { date: string; totals: { base: number } }[],
  expenses: { date: string; base: number; deductible: boolean }[],
  year: number,
  monthIndex: number,
) {
  const income = invoices
    .filter((inv) => {
      const d = parseISODate(inv.date);
      return d.getUTCFullYear() === year && d.getUTCMonth() === monthIndex;
    })
    .reduce((sum, inv) => sum + inv.totals.base, 0);

  const expenseTotal = expenses
    .filter((e) => {
      if (!e.deductible) return false;
      const d = parseISODate(e.date);
      return d.getUTCFullYear() === year && d.getUTCMonth() === monthIndex;
    })
    .reduce((sum, e) => sum + e.base, 0);

  return { income, expenses: expenseTotal };
}

function sumYear(
  invoices: { date: string; totals: { base: number } }[],
  expenses: { date: string; base: number; deductible: boolean }[],
  year: number,
) {
  const income = invoices
    .filter((inv) => parseISODate(inv.date).getUTCFullYear() === year)
    .reduce((sum, inv) => sum + inv.totals.base, 0);

  const expenseTotal = expenses
    .filter((e) => e.deductible && parseISODate(e.date).getUTCFullYear() === year)
    .reduce((sum, e) => sum + e.base, 0);

  return { income, expenses: expenseTotal };
}
