import "server-only";
import Stripe from "stripe";
import { getMode } from "@/lib/mode";

/**
 * Stripe is used by the hosted edition only, configured with:
 *
 *   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_AUTOMATIC_TAX ("false" to disable)
 *
 * Products, prices and the customer portal are created by `scripts/stripe-setup.ts`.
 */
let client: Stripe | undefined;

/**
 * Without a key, plans cannot be bought, so nothing is restricted either:
 * locking people out with no way to subscribe would help nobody.
 */
export function isBillingEnabled(): boolean {
  return getMode() === "hosted" && Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  if (!isBillingEnabled()) throw new Error("Stripe is only available in hosted mode with STRIPE_SECRET_KEY set.");
  return (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!, { timeout: 15_000 }));
}

/** The customer's page in the Stripe dashboard. */
export function stripeCustomerUrl(customerId: string): string {
  const live = /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "");
  return `https://dashboard.stripe.com/${live ? "" : "test/"}customers/${customerId}`;
}

/** Taxes are added by Stripe Tax unless explicitly turned off. */
export const isAutomaticTaxEnabled = () => process.env.STRIPE_AUTOMATIC_TAX !== "false";

/** Public URL of this installation, without a trailing slash. */
export function appUrl(path: string): string {
  const base = process.env.BETTER_AUTH_URL;
  if (!base) throw new Error("BETTER_AUTH_URL is not set.");
  return base.replace(/\/+$/, "") + path;
}
