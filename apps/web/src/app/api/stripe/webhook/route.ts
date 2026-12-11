import type Stripe from "stripe";
import { getStripe, isBillingEnabled } from "@/lib/billing/stripe";
import { syncCustomer } from "@/lib/billing/sync";

/** Every event that can change a subscription. Keep in sync with deploy/README.md. */
const HANDLED = new Set<string>([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.payment_failed",
]);

/**
 * Stripe webhook. The signature proves the request comes from Stripe; the
 * event only tells us which customer to sync. If the sync fails we answer 500
 * and Stripe retries.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!isBillingEnabled() || !secret) return new Response("Billing is not configured", { status: 404 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (HANDLED.has(event.type)) {
    const { customer } = event.data.object as { customer?: string | { id: string } | null };
    const customerId = typeof customer === "string" ? customer : customer?.id;
    if (customerId) {
      try {
        await syncCustomer(customerId);
      } catch (error) {
        console.error(`[billing] webhook ${event.type} (${event.id})`, error);
        return new Response("Sync failed", { status: 500 });
      }
    }
  }
  return Response.json({ received: true });
}
