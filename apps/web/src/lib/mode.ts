/**
 * Trimestra runs from the same code in three editions, chosen with the
 * `TRIMESTRA_MODE` environment variable:
 *
 * - `demo`: sample data that resets daily, a demo banner, and outgoing actions
 *   (emails, payments) replaced by a notice.
 * - `selfhosted`: installed by the user; sends an anonymous daily ping that can
 *   be disabled with `TELEMETRY_DISABLED=true`.
 * - `hosted`: run by us, with plans and payments.
 */
export type Mode = "demo" | "selfhosted" | "hosted";

const MODES: readonly Mode[] = ["demo", "selfhosted", "hosted"];

export function getMode(): Mode {
  const value = process.env.TRIMESTRA_MODE;
  return MODES.includes(value as Mode) ? (value as Mode) : "demo";
}

/**
 * `SIGNUPS_CLOSED=true` stops new accounts, by password or by magic link.
 * People who already have an account sign in as usual.
 */
export const areSignupsClosed = () => process.env.SIGNUPS_CLOSED === "true";

export const isDemo = () => getMode() === "demo";

/**
 * The public demo. Use it for every "try the demo" link: `/app` is only the
 * demo in the demo edition, and asks to sign in everywhere else.
 */
export const DEMO_URL = "https://trimestra-demo.danoglez.dev/app";

/**
 * The public website. Social cards need absolute URLs, and pages are rendered
 * when the image is built, before any install sets its own address, so links
 * shared from every edition show the card served from here.
 */
export const SITE_URL = "https://trimestra.danoglez.dev";
