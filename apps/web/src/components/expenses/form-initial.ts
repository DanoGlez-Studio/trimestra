import { formatEUR } from "@trimestra/core";

/* Shared by the server pages and the expense form, so it cannot live in the client component. */

export type ExpenseRecurringChoice = "" | "monthly" | "yearly";

export interface ExpenseFormInitial {
  date: string;
  supplier: string;
  category: string;
  /** EUR text, Spanish style (e.g. `12,50`). */
  base: string;
  tax: string;
  deductible: boolean;
  recurring: ExpenseRecurringChoice;
}

export function expenseToFormInitial(expense: {
  date: string;
  supplier: string;
  category: string;
  base: number;
  tax: number;
  deductible: boolean;
  recurring?: "monthly" | "yearly" | null;
}): ExpenseFormInitial {
  return {
    date: expense.date,
    supplier: expense.supplier,
    category: expense.category,
    base: formatEUR(expense.base, { symbol: false }),
    tax: formatEUR(expense.tax, { symbol: false }),
    deductible: expense.deductible,
    recurring: expense.recurring ?? "",
  };
}
