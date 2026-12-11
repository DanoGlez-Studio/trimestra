import { createHash, randomBytes } from "node:crypto";

/** 256 random bits: enough that a hash can be stored instead of the token. */
export const newPortalToken = () => randomBytes(32).toString("base64url");

export const hashPortalToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Shape of our tokens, to reject anything else before touching the database. */
export const isPortalToken = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);

export const PORTAL_COOKIE = "trimestra_portal";

const DAY = 24 * 60 * 60 * 1000;

/** How long each way in lasts. */
export const PORTAL_LINK_DAYS = { invoiceEmail: 30, copied: 30 } as const;
export const ACCESS_LINK_MINUTES = 60;
export const SESSION_DAYS = 30;
/** One access email per client in this time, so nobody can flood their inbox. */
export const ACCESS_EMAIL_PAUSE_SECONDS = 60;

export const daysFrom = (now: Date, days: number) => new Date(now.getTime() + days * DAY);
export const minutesFrom = (now: Date, minutes: number) => new Date(now.getTime() + minutes * 60_000);

/** Public address of a portal page. */
export function portalUrl(path: string): string {
  const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/+$/, "");
  return `${base}${path}`;
}
