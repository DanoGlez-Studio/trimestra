import { monthLong, parseISODate, type Cents } from "@trimestra/core";
import type { Expense } from "@/lib/data";
import { FLAT_RATE_DURATION_MONTHS, FLAT_RATE_END, SOCIAL_SECURITY_CATEGORY } from "./constants";

export interface ContributionRow {
  id: string;
  monthLabel: string;
  concept: string;
  chargeDate: string;
  amount: Cents;
  receiptPending: boolean;
}

export interface SocialSecuritySummary {
  contributions: Expense[];
  monthlyAmount: Cents;
  yearPaid: Cents;
  year: number;
  enrollmentDate: string | null;
  nextCharge: Expense | null;
  flatRateActive: boolean;
  daysRemaining: number;
  monthsElapsed: number;
  monthsTotal: number;
  progressPercent: number;
  rows: ContributionRow[];
}

/** Calendar-day difference between two ISO dates (`to - from`). */
export function daysBetween(from: string, to: string): number {
  const ms = parseISODate(to).getTime() - parseISODate(from).getTime();
  return Math.round(ms / (24 * 60 * 60 * 1000));
}

function capitalize(value: string): string {
  return value.length === 0 ? value : value[0]!.toUpperCase() + value.slice(1);
}

function monthLabelFromIso(iso: string): string {
  return capitalize(monthLong(parseISODate(iso).getUTCMonth()));
}

/** Start of the flat-rate window: `FLAT_RATE_DURATION_MONTHS` before the end date. */
function flatRateStart(endIso: string): string {
  const end = parseISODate(endIso);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - FLAT_RATE_DURATION_MONTHS + 1, 1));
  return start.toISOString().slice(0, 10);
}

/**
 * `flatRate` is only true in the demo: real accounts cannot tell us yet whether
 * they have the flat rate, so nothing is said about it.
 */
export function summarizeSocialSecurity(
  expenses: readonly Expense[],
  today: string,
  flatRate: boolean,
): SocialSecuritySummary {
  const contributions = expenses
    .filter((e) => e.category === SOCIAL_SECURITY_CATEGORY)
    .sort((a, b) => b.date.localeCompare(a.date));

  const todayDate = parseISODate(today);
  const year = todayDate.getUTCFullYear();

  const paidThisYear = contributions.filter(
    (e) => parseISODate(e.date).getUTCFullYear() === year && e.date <= today,
  );
  const yearPaid = paidThisYear.reduce((sum, e) => sum + e.base + e.tax, 0);

  const chronological = [...contributions].sort((a, b) => a.date.localeCompare(b.date));
  const enrollmentDate = flatRate ? (chronological[0]?.date ?? null) : null;
  const nextCharge = chronological.find((e) => e.date >= today) ?? null;

  const monthlyAmount =
    nextCharge?.base ?? contributions[0]?.base ?? paidThisYear[paidThisYear.length - 1]?.base ?? 0;

  const daysRemaining = Math.max(0, daysBetween(today, FLAT_RATE_END));
  const flatRateActive = flatRate && today <= FLAT_RATE_END;
  const start = flatRateStart(FLAT_RATE_END);
  const totalDays = Math.max(1, daysBetween(start, FLAT_RATE_END));
  const elapsedDays = Math.min(totalDays, Math.max(0, daysBetween(start, today)));
  const progressPercent = flatRateActive ? Math.round((elapsedDays / totalDays) * 100) : 100;

  const startMonth = parseISODate(start);
  const monthsElapsed = flatRateActive
    ? Math.min(
        FLAT_RATE_DURATION_MONTHS,
        Math.max(
          0,
          (todayDate.getUTCFullYear() - startMonth.getUTCFullYear()) * 12 +
            todayDate.getUTCMonth() -
            startMonth.getUTCMonth() +
            1,
        ),
      )
    : FLAT_RATE_DURATION_MONTHS;

  const concept = flatRateActive ? "Cuota RETA · tarifa plana" : "Cuota RETA";

  const rows: ContributionRow[] = contributions.map((e) => ({
    id: e.id,
    monthLabel: monthLabelFromIso(e.date),
    concept,
    chargeDate: e.date,
    amount: e.base + e.tax,
    receiptPending: Boolean(e.missingReceipt) || e.date > today,
  }));

  return {
    contributions,
    monthlyAmount,
    yearPaid,
    year,
    enrollmentDate,
    nextCharge,
    flatRateActive,
    daysRemaining,
    monthsElapsed,
    monthsTotal: FLAT_RATE_DURATION_MONTHS,
    progressPercent,
    rows,
  };
}
