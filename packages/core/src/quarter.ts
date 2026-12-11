import { type QuarterRef, isInQuarter, quarterOf } from "./dates";
import { type Cents, percentOf } from "./money";
import { findDocumentRate, INCOME_TAX_PREPAYMENT_PERCENT, type IndirectTax, REGIONS, type TaxRegion } from "./tax";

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
  /** All indirect tax together. Screens use `estimateIndirectTaxes`, which separates IVA and IGIC. */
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

export interface IndirectTaxEstimate {
  region: TaxRegion;
  tax: IndirectTax;
  /** Quarterly return: 420 for IGIC, 303 for IVA. */
  model: string;
  outputTax: Cents;
  inputTax: Cents;
  /** To pay. Negative = to offset. */
  result: Cents;
}

/**
 * Indirect tax of a quarter, one estimate per tax: somebody who moves between
 * regions files IVA and IGIC in different returns, and they never offset each
 * other. Usually there is only one, and a quarter keeps the tax it was invoiced
 * with even if the region changes later.
 *
 * Expenses do not record which tax they carry: they go with the only tax of the
 * quarter or, when it mixes both, with the one of the current region.
 */
export function estimateIndirectTaxes(
  ref: QuarterRef,
  invoices: { date: string; taxRateId: string; tax: Cents }[],
  expenses: ExpenseForTax[],
  currentRegion: TaxRegion,
): IndirectTaxEstimate[] {
  const charged = invoices
    .filter((i) => isInQuarter(i.date, ref))
    .map((i) => ({ region: findDocumentRate(i.taxRateId).region, tax: i.tax }));
  const others = new Set(charged.map((i) => i.region).filter((region) => region !== currentRegion));
  const usesCurrent = others.size === 0 || charged.some((i) => i.region === currentRegion);
  const regions = usesCurrent ? [currentRegion, ...others] : [...others];
  const inputTax = sum(expenses.filter((e) => e.deductible && isInQuarter(e.date, ref)).map((e) => e.tax));

  return regions.map((region, index) => {
    const output = sum(charged.filter((i) => i.region === region).map((i) => i.tax));
    const input = index === 0 ? inputTax : 0;
    const { tax, quarterlyModel } = REGIONS[region];
    return { region, tax, model: quarterlyModel, outputTax: output, inputTax: input, result: output - input };
  });
}

/** What the indirect taxes add to the quarter's bill: one to offset does not reduce the other. */
export function indirectTaxTotal(taxes: IndirectTaxEstimate[]): Cents {
  return taxes.length === 1 ? taxes[0].result : sum(taxes.map((t) => Math.max(0, t.result)));
}
