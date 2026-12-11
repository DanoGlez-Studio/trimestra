"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { resolveCheckoutSelection, TRIAL_DAYS } from "@/components/billing/plans";
import { db, schema } from "@/db";
import { getBillingAccess } from "@/lib/billing/access";
import { promoCodeProblem, type PromoCode } from "@/lib/billing/discounts";
import { findPromoCode } from "@/lib/billing/promo-codes";
import { appUrl, getStripe, isAutomaticTaxEnabled, isBillingEnabled } from "@/lib/billing/stripe";
import { isEnded, priceLookupKey, promoCodeHistory, STRIPE_APP, toSubscriptionFields } from "@/lib/billing/subscription";
import { syncCustomer } from "@/lib/billing/sync";
import { getCurrentWorkspace } from "@/lib/workspace";

const SUBSCRIPTION_PAGE = "/app/suscripcion";

/** Only the owner of the workspace handles its subscription. */
async function requireBillingOwner(): Promise<string> {
  const { workspaceId, role, demo, agent } = await getCurrentWorkspace();
  if (demo || agent || !isBillingEnabled()) redirect("/app");
  if (role !== "owner") redirect(`${SUBSCRIPTION_PAGE}?error=owner`);
  return workspaceId;
}

async function findCustomerId(workspaceId: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: schema.subscriptions.stripeCustomerId })
    .from(schema.subscriptions)
    .where(eq(schema.subscriptions.workspaceId, workspaceId))
    .limit(1);
  return row?.id;
}

async function getOrCreateCustomer(workspaceId: string): Promise<string> {
  const existing = await findCustomerId(workspaceId);
  if (existing) return existing;

  const [workspace] = await db
    .select({ name: schema.workspaces.name, email: schema.workspaces.email })
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, workspaceId))
    .limit(1);
  const customer = await getStripe().customers.create({
    name: workspace.name,
    email: workspace.email || undefined,
    preferred_locales: ["es"],
    metadata: { app: STRIPE_APP, workspaceId },
    // Printed on every invoice, e.g. the reason why no tax is added.
    ...(process.env.LEGAL_INVOICE_NOTE ? { invoice_settings: { footer: process.env.LEGAL_INVOICE_NOTE } } : {}),
  });
  // Two clicks at once: the first row wins and the other customer stays unused.
  await db
    .insert(schema.subscriptions)
    .values({ workspaceId, stripeCustomerId: customer.id })
    .onDuplicateKeyUpdate({ set: { workspaceId } });
  return (await findCustomerId(workspaceId))!;
}

/** The person has to see why the discount is gone before paying, so the checkout stops here. */
class PromoCodeError extends Error {}

/** Creates the Stripe Checkout page, or returns null if there is already a subscription. */
async function createCheckoutUrl(
  workspaceId: string,
  planParam: string,
  cycleParam: string,
  promoInput: string,
): Promise<string | null> {
  const stripe = getStripe();
  const { plan, cycle } = resolveCheckoutSelection(planParam, cycleParam);
  const customer = await getOrCreateCustomer(workspaceId);

  // Ask Stripe, not our copy: a webhook may still be on its way.
  const { data: all } = await stripe.subscriptions.list({ customer, status: "all", limit: 100 });
  const previous = all.filter((subscription) => toSubscriptionFields(subscription));
  if (previous.some((subscription) => !isEnded(subscription.status))) {
    await syncCustomer(customer);
    return null;
  }

  let promo: PromoCode | null = null;
  if (promoInput) {
    promo = await findPromoCode(promoInput);
    const problem = promoCodeProblem(promo, promoCodeHistory(previous), new Date());
    if (problem) throw new PromoCodeError(problem);
  }

  const lookupKey = priceLookupKey(plan.id, cycle);
  const { data: prices } = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  if (!prices[0]) throw new Error(`Stripe price "${lookupKey}" not found. Run scripts/stripe-setup.`);

  // Only one open checkout per customer, so nobody can pay for two plans.
  const { data: open } = await stripe.checkout.sessions.list({ customer, status: "open", limit: 100 });
  for (const session of open) await stripe.checkout.sessions.expire(session.id);

  const subscriptionData: Stripe.Checkout.SessionCreateParams.SubscriptionData = {
    // The code stays written here after its discount ends, so nobody uses it twice.
    metadata: { app: STRIPE_APP, workspaceId, ...(promo ? { promo_code_id: promo.id, promo_code: promo.code } : {}) },
  };
  // The free trial is for the first subscription only.
  if (previous.length === 0) subscriptionData.trial_period_days = TRIAL_DAYS;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: workspaceId,
    line_items: [{ price: prices[0].id, quantity: 1 }],
    subscription_data: subscriptionData,
    ...(promo ? { discounts: [{ promotion_code: promo.id }] } : {}),
    payment_method_collection: "always",
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    customer_update: { name: "auto", address: "auto" },
    automatic_tax: { enabled: isAutomaticTaxEnabled() },
    locale: "es",
    success_url: appUrl("/api/stripe/return"),
    cancel_url: appUrl(`/checkout?${new URLSearchParams({ plan: plan.id, cycle, ...(promo ? { codigo: promo.code } : {}) })}`),
  });
  return session.url;
}

/** Sends the owner to Stripe Checkout for the chosen plan. */
export async function startCheckout(formData: FormData): Promise<void> {
  const workspaceId = await requireBillingOwner();
  // They may have been given free access with the checkout already open.
  if ((await getBillingAccess()).complimentary) redirect(SUBSCRIPTION_PAGE);
  const plan = String(formData.get("plan") ?? "");
  const cycle = String(formData.get("cycle") ?? "");
  const code = String(formData.get("codigo") ?? "").slice(0, 100);
  let target: string;
  try {
    target = (await createCheckoutUrl(workspaceId, plan, cycle, code)) ?? SUBSCRIPTION_PAGE;
  } catch (error) {
    const params = new URLSearchParams({ plan, cycle, ...(code ? { codigo: code } : {}) });
    // The checkout page checks the code again and explains the problem.
    if (!(error instanceof PromoCodeError)) {
      console.error("[billing] checkout", error);
      params.set("error", "stripe");
    }
    target = `/checkout?${params}`;
  }
  redirect(target);
}

/** Sends the owner to the Stripe customer portal: card, plan, invoices and cancellation. */
export async function openBillingPortal(): Promise<void> {
  const workspaceId = await requireBillingOwner();
  const customer = await findCustomerId(workspaceId);
  if (!customer) redirect("/checkout");
  let target: string;
  try {
    const stripe = getStripe();
    const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
    const configuration = data.find((c) => c.metadata?.app === STRIPE_APP);
    if (!configuration) throw new Error("Stripe portal configuration not found. Run scripts/stripe-setup.");
    const session = await stripe.billingPortal.sessions.create({
      customer,
      configuration: configuration.id,
      locale: "es",
      return_url: appUrl("/api/stripe/return"),
    });
    target = session.url;
  } catch (error) {
    console.error("[billing] portal", error);
    target = `${SUBSCRIPTION_PAGE}?error=stripe`;
  }
  redirect(target);
}
