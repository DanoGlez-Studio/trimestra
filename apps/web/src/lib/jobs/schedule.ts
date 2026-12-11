import { addDays, parseISODate, toISODate } from "@trimestra/core";

export type Frequency = "monthly" | "quarterly" | "yearly";

const MONTHS: Record<Frequency, number> = { monthly: 1, quarterly: 3, yearly: 12 };

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  monthly: "Cada mes",
  quarterly: "Cada trimestre",
  yearly: "Cada año",
};

/** `dayOfMonth` in that month, or its last day when it is shorter (31 → 28 February). */
function onDay(year: number, month: number, dayOfMonth: number): string {
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return toISODate(new Date(Date.UTC(year, month, Math.min(dayOfMonth, last))));
}

/** The date one period after `date`, keeping the chosen day of the month. */
export function nextOccurrence(date: string, frequency: Frequency, dayOfMonth: number): string {
  const d = parseISODate(date);
  return onDay(d.getUTCFullYear(), d.getUTCMonth() + MONTHS[frequency], dayOfMonth);
}

/**
 * The latest occurrence due by `today`, and the one after it. When the server
 * was off for a while, the missed ones are skipped: only one invoice is made.
 */
export function dueOccurrence(
  nextDate: string,
  today: string,
  frequency: Frequency,
  dayOfMonth: number,
): { date: string; following: string } | null {
  if (nextDate > today) return null;
  let date = nextDate;
  let following = nextOccurrence(date, frequency, dayOfMonth);
  while (following <= today) {
    date = following;
    following = nextOccurrence(date, frequency, dayOfMonth);
  }
  return { date, following };
}

/** Days between two ISO dates. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);
}

export { addDays };

export type ReminderKind = "before" | "after";

/** Which reminder an invoice is due for today, if any. Pure, for the tests. */
export function reminderDue(
  invoice: { dueDate: string | null; due: number; displayStatus: string; client: { email: string } },
  today: string,
  settings: { since: string; before: number; after: number },
): ReminderKind | null {
  const { dueDate } = invoice;
  if (!dueDate || dueDate < settings.since || invoice.due <= 0 || !invoice.client.email.trim()) return null;
  if (invoice.displayStatus === "draft" || invoice.displayStatus === "void") return null;
  const left = daysBetween(today, dueDate);
  if (left >= 0 && left <= settings.before) return "before";
  if (left < 0 && -left >= settings.after) return "after";
  return null;
}

