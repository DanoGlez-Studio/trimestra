import {
  estimateIndirectTaxes,
  filingDeadline,
  isInQuarter,
  summarizeQuarter,
  type QuarterRef,
  type TaxRegion,
} from "@trimestra/core";
import type { Expense, InvoiceView } from "@/lib/data";

/** Invoices that count for taxes: everything issued and not voided. */
export const taxableInvoices = (invoices: InvoiceView[]) =>
  invoices.filter((invoice) => invoice.displayStatus !== "draft" && invoice.displayStatus !== "void");

/**
 * Estimate of a quarter, the same for the taxes page and for AI agents.
 * `region` is the current one; a quarter can still mix IVA and IGIC.
 */
export function estimateQuarter(ref: QuarterRef, invoices: InvoiceView[], expenses: Expense[], region: TaxRegion) {
  const issued = taxableInvoices(invoices).map(({ date, taxRateId, totals }) => ({
    date,
    taxRateId,
    base: totals.base,
    tax: totals.tax,
    irpf: totals.irpf,
  }));
  return {
    summary: summarizeQuarter(ref, issued, expenses),
    /** One per tax: usually one, two if the quarter mixes IVA and IGIC. */
    indirectTaxes: estimateIndirectTaxes(ref, issued, expenses, region),
    irpfWithheld: issued.filter((i) => isInQuarter(i.date, ref)).reduce((sum, i) => sum + i.irpf, 0),
    deadline: filingDeadline(ref),
  };
}
