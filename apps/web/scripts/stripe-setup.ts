/**
 * Creates (or updates) the Trimestra products, prices and customer portal in
 * the Stripe account of STRIPE_SECRET_KEY. Safe to run again: it only creates
 * what is missing. If a price changed in `plans.ts`, it creates the new one for
 * new customers; existing subscriptions keep the price they signed up with.
 *
 *   pnpm --filter @trimestra/web stripe:setup     (uses .env.local)
 *   node ./scripts/stripe-setup.mjs               (inside the container)
 */
import Stripe from "stripe";
import { PLANS, type BillingCycle } from "../src/components/billing/plans";
import { priceLookupKey, productId, STRIPE_APP } from "../src/lib/billing/subscription";

async function main() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
  const stripe = new Stripe(key);
  console.log(/^(sk|rk)_live_/.test(key) ? "Stripe LIVE mode." : "Stripe test mode.");

  const portalProducts: { product: string; prices: string[] }[] = [];

  for (const plan of Object.values(PLANS)) {
    const id = productId(plan.id);
    const fields = {
      name: `Trimestra ${plan.name}`,
      // Software as a service, business use.
      tax_code: "txcd_10103001",
      metadata: { app: STRIPE_APP, plan: plan.id },
    };
    try {
      await stripe.products.update(id, fields);
    } catch (error) {
      if (!(error instanceof Stripe.errors.StripeError) || error.code !== "resource_missing") throw error;
      await stripe.products.create({ id, ...fields });
    }

    const prices: string[] = [];
    const cycles: [BillingCycle, number | null][] = [
      ["month", plan.monthlyCents],
      ["year", plan.yearlyCents],
    ];
    for (const [cycle, amount] of cycles) {
      if (amount === null) continue;
      const lookupKey = priceLookupKey(plan.id, cycle);
      const { data } = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
      const same = data[0]?.unit_amount === amount && data[0].currency === "eur";
      const price = same
        ? data[0]
        : await stripe.prices.create({
            product: id,
            currency: "eur",
            unit_amount: amount,
            recurring: { interval: cycle },
            tax_behavior: "exclusive",
            lookup_key: lookupKey,
            transfer_lookup_key: true,
            metadata: { app: STRIPE_APP, plan: plan.id },
          });
      prices.push(price.id);
      console.log(`${lookupKey}: ${amount / 100} EUR ${same ? "(unchanged)" : "(created)"}`);
    }
    // Subscribers can only switch to plans on sale.
    if (plan.available) portalProducts.push({ product: id, prices });
  }

  const features: Stripe.BillingPortal.ConfigurationCreateParams.Features = {
    customer_update: { enabled: true, allowed_updates: ["name", "email", "address", "tax_id"] },
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: "at_period_end" },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ["price"],
      // Charge an upgrade now: otherwise a yearly plan would not pay the difference until it renews.
      proration_behavior: "always_invoice",
      products: portalProducts,
    },
  };
  const { data: configurations } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = configurations.find((c) => c.metadata?.app === STRIPE_APP);
  if (existing) await stripe.billingPortal.configurations.update(existing.id, { features });
  else await stripe.billingPortal.configurations.create({ features, metadata: { app: STRIPE_APP } });
  console.log(`Customer portal ${existing ? "updated" : "created"}.`);
}

main().catch((error) => {
  console.error("Stripe setup failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
