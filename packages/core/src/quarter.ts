import { type QuarterRef, isInQuarter, quarterOf } from "./dates";
import { type Cents, percentOf } from "./money";
import { INCOME_TAX_PREPAYMENT_PERCENT } from "./tax";

export interface IssuedInvoiceForTax {
  date: string;
  base: Cents;
  tax: Cents;
  irpf: Cents;
  void?: boolean;
}

export interface ExpenseForTax {
  date: string;
  base: Cents;
  tax: Cents;
  deductible: boolean;
}

export interface QuarterSummary {
  ref: QuarterRef;
  income: Cents;
  deductibleExpenses: Cents;
  netIncome: Cents;
  outputTax: Cents;
  inputTax: Cents;
  /** Indirect tax to pay (IGIC model 420 or IVA model 303). Negative = to offset. */
  indirectTaxResult: Cents;
  /** Estimated income tax prepayment (model 130). Never negative. */
  incomeTaxPrepayment: Cents;
}

function upToQuarter(iso: string, ref: QuarterRef): boolean {
  const q = quarterOf(iso);
  return q.year === ref.year && q.quarter <= ref.quarter;
}

const sum = (values: Cents[]) => values.reduce((a, b) => a + b, 0);

/**
 * Quarterly estimate for a self-employed person in direct estimation.
 *
 * Model 130 is cumulative: 20 % of the net income from 1 January to the end of
 * the quarter, minus the withholdings received in that period and the
 * prepayments of previous quarters. This is an estimate, not a tax return.
 */
export function summarizeQuarter(
  ref: QuarterRef,
  invoices: IssuedInvoiceForTax[],
  expenses: ExpenseForTax[],
): QuarterSummary {
  const valid = invoices.filter((i) => !i.void);
  const deductible = expenses.filter((e) => e.deductible);

  const qInvoices = valid.filter((i) => isInQuarter(i.date, ref));
  const qExpenses = deductible.filter((e) => isInQuarter(e.date, ref));

  const income = sum(qInvoices.map((i) => i.base));
  const deductibleExpenses = sum(qExpenses.map((e) => e.base));
  const outputTax = sum(qInvoices.map((i) => i.tax));
  const inputTax = sum(qExpenses.map((e) => e.tax));

  let previousPrepayments = 0;
  for (let q = 1; q < ref.quarter; q++) {
    previousPrepayments += summarizeQuarter({ year: ref.year, quarter: q as QuarterRef["quarter"] }, invoices, expenses)
      .incomeTaxPrepayment;
  }

  const ytdNet =
    sum(valid.filter((i) => upToQuarter(i.date, ref)).map((i) => i.base)) -
    sum(deductible.filter((e) => upToQuarter(e.date, ref)).map((e) => e.base));
  const ytdWithholdings = sum(valid.filter((i) => upToQuarter(i.date, ref)).map((i) => i.irpf));
  const prepayment =
    percentOf(Math.max(0, ytdNet), INCOME_TAX_PREPAYMENT_PERCENT) - ytdWithholdings - previousPrepayments;

  return {
    ref,
    income,
    deductibleExpenses,
    netIncome: income - deductibleExpenses,
    outputTax,
    inputTax,
    indirectTaxResult: outputTax - inputTax,
    incomeTaxPrepayment: Math.max(0, prepayment),
  };
}
