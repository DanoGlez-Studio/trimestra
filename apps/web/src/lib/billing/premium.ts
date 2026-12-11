/** Pure rules of premium access, given for free by an administrator. No database here, so it can be unit tested. */
import { addDays, formatDate } from "@trimestra/core";
import { endOfDayInSpain, lastDayInSpain } from "./discounts";
import { isEnded } from "./subscription";

/** Longer than this should be access without an end date. */
export const MAX_PREMIUM_DAYS = 5 * 365;

export interface PremiumGrant {
  /** First instant without access; null when it does not end. */
  endsAt: Date | null;
}

export function isPremiumActive(grant: PremiumGrant | null | undefined, now: Date): boolean {
  return Boolean(grant && (!grant.endsAt || grant.endsAt > now));
}

/** "hasta el 31/12/2026" or "sin fecha de fin". */
export function premiumDurationLabel({ endsAt }: PremiumGrant): string {
  return endsAt ? `hasta el ${formatDate(lastDayInSpain(endsAt))}` : "sin fecha de fin";
}

/** The end of premium access that lasts through `lastDay` (ISO), or why that day is not valid. */
export function premiumEnd(lastDay: string | null, today: string): { endsAt: Date | null } | { problem: string } {
  if (lastDay === null) return { endsAt: null };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastDay) || Number.isNaN(Date.parse(lastDay))) return { problem: "Elige una fecha válida." };
  if (lastDay < today) return { problem: "Esa fecha ya ha pasado." };
  const limit = addDays(today, MAX_PREMIUM_DAYS);
  if (lastDay > limit) return { problem: `Como máximo, hasta el ${formatDate(limit)}. Para más tiempo, elige sin fecha de fin.` };
  return { endsAt: endOfDayInSpain(lastDay) };
}

/** Whether a subscription will keep charging: premium access would not stop it, so it has to be cancelled first. */
export function keepsCharging(subscription: { status: string | null; cancelAtPeriodEnd: boolean } | null | undefined): boolean {
  return Boolean(subscription && !isEnded(subscription.status) && !subscription.cancelAtPeriodEnd);
}
