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

export const isDemo = () => getMode() === "demo";
