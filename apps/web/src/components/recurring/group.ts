import {
  type Cents,
  parseISODate,
  toISODate,
} from "@trimestra/core";
import type { Expense } from "@/lib/data";

export type Cadence = NonNullable<Expense["recurring"]>;

export type MonthReceiptStatus = "ok" | "missing" | "none";

export interface RecurringSubscription {
  supplier: string;
  category: string;
  cadence: Cadence;
  usualAmount: Cents;
  lastChargeDate: string;
  nextExpectedDate: string;
  /** True when the current calendar month has an expense with missingReceipt. */
  missingReceiptThisMonth: boolean;
  /** Receipt status for months 0–11 of the reference year. */
  months: MonthReceiptStatus[];
}

export interface SupplierSummary {
  name: string;
  category: string;
  expenseCount: number;
  yearlyTotal: Cents;
}

export interface CategorySummary {
  name: string;
  yearlyTotal: Cents;
  expenseCount: number;
}

export interface RecurringOverview {
  year: number;
  subscriptions: RecurringSubscription[];
  /** Sum of usual amounts for monthly subscriptions. */
  monthlyTotal: Cents;
  suppliers: SupplierSummary[];
  categories: CategorySummary[];
}

const CADENCE_LABEL: Record<Cadence, string> = {
  monthly: "Mensual",
  yearly: "Anual",
};

export function cadenceLabel(cadence: Cadence): string {
  return CADENCE_LABEL[cadence];
}

const MONTH_INITIALS = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] as const;

export function monthInitial(monthIndex: number): string {
  return MONTH_INITIALS[monthIndex] ?? "";
}

function expenseTotal(expense: Expense): Cents {
  return expense.base + expense.tax;
}

function yearOf(iso: string): number {
  return parseISODate(iso).getUTCFullYear();
}

function monthIndexOf(iso: string): number {
  return parseISODate(iso).getUTCMonth();
}

function sameYearMonth(iso: string, year: number, monthIndex: number): boolean {
  const d = parseISODate(iso);
  return d.getUTCFullYear() === year && d.getUTCMonth() === monthIndex;
}

/** Advances a charge date by one cadence period (calendar months/years, UTC). */
export function nextChargeDate(lastDate: string, cadence: Cadence): string {
  const d = parseISODate(lastDate);
  if (cadence === "yearly") {
    d.setUTCFullYear(d.getUTCFullYear() + 1);
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return toISODate(d);
}

/** Most frequent total; ties break toward the most recent expense. */
function usualAmountFrom(expenses: readonly Expense[]): Cents {
  const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  const counts = new Map<Cents, number>();
  for (const expense of sorted) {
    const total = expenseTotal(expense);
    counts.set(total, (counts.get(total) ?? 0) + 1);
  }
  let best = expenseTotal(sorted[0]!);
  let bestCount = 0;
  for (const [total, count] of counts) {
    if (count > bestCount) {
      best = total;
      bestCount = count;
    }
  }
  return best;
}

function buildMonthStatuses(expenses: readonly Expense[], year: number): MonthReceiptStatus[] {
  return Array.from({ length: 12 }, (_, month) => {
    const inMonth = expenses.filter((e) => sameYearMonth(e.date, year, month));
    if (inMonth.length === 0) return "none";
    if (inMonth.some((e) => e.missingReceipt)) return "missing";
    return "ok";
  });
}

function groupBySupplier(expenses: readonly Expense[]): Map<string, Expense[]> {
  const map = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const list = map.get(expense.supplier);
    if (list) list.push(expense);
    else map.set(expense.supplier, [expense]);
  }
  return map;
}

/**
 * Builds the recurring-expenses overview for a reference “today”.
 * Subscriptions come from expenses with `recurring` set; suppliers and
 * categories summarize every expense in the current year.
 */
export function buildRecurringOverview(
  expenses: readonly Expense[],
  today: string,
): RecurringOverview {
  const year = yearOf(today);
  const todayMonth = monthIndexOf(today);
  const yearExpenses = expenses.filter((e) => yearOf(e.date) === year);

  const recurring = expenses.filter((e) => e.recurring);
  const bySupplier = groupBySupplier(recurring);

  const subscriptions: RecurringSubscription[] = [];
  for (const [supplier, group] of bySupplier) {
    const sorted = [...group].sort((a, b) => b.date.localeCompare(a.date));
    const latest = sorted[0]!;
    const cadence = latest.recurring!;
    const lastChargeDate = latest.date;
    const missingReceiptThisMonth = group.some(
      (e) => sameYearMonth(e.date, year, todayMonth) && e.missingReceipt,
    );

    subscriptions.push({
      supplier,
      category: latest.category,
      cadence,
      usualAmount: usualAmountFrom(group),
      lastChargeDate,
      nextExpectedDate: nextChargeDate(lastChargeDate, cadence),
      missingReceiptThisMonth,
      months: buildMonthStatuses(
        group.filter((e) => yearOf(e.date) === year),
        year,
      ),
    });
  }

  subscriptions.sort((a, b) => {
    if (a.missingReceiptThisMonth !== b.missingReceiptThisMonth) {
      return a.missingReceiptThisMonth ? -1 : 1;
    }
    return a.supplier.localeCompare(b.supplier, "es");
  });

  const monthlyTotal = subscriptions
    .filter((s) => s.cadence === "monthly")
    .reduce((sum, s) => sum + s.usualAmount, 0);

  const suppliers: SupplierSummary[] = [...groupBySupplier(yearExpenses).entries()]
    .map(([name, group]) => {
      const sorted = [...group].sort((a, b) => b.date.localeCompare(a.date));
      return {
        name,
        category: sorted[0]!.category,
        expenseCount: group.length,
        yearlyTotal: group.reduce((sum, e) => sum + expenseTotal(e), 0),
      };
    })
    .sort((a, b) => b.yearlyTotal - a.yearlyTotal || a.name.localeCompare(b.name, "es"));

  const categoryMap = new Map<string, { yearlyTotal: Cents; expenseCount: number }>();
  for (const expense of yearExpenses) {
    const current = categoryMap.get(expense.category) ?? { yearlyTotal: 0, expenseCount: 0 };
    current.yearlyTotal += expenseTotal(expense);
    current.expenseCount += 1;
    categoryMap.set(expense.category, current);
  }

  const categories: CategorySummary[] = [...categoryMap.entries()]
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.yearlyTotal - a.yearlyTotal || a.name.localeCompare(b.name, "es"));

  return { year, subscriptions, monthlyTotal, suppliers, categories };
}
