import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getStripe } from "./stripe";
import { pickSubscription } from "./subscription";

/**
 * Copies a customer's current subscription from Stripe to our database.
 *
 * It always reads the latest state instead of trusting the webhook payload, so
 * repeated or out-of-order events are harmless. The row stays locked while
 * reading, so two syncs at once cannot leave the older state behind.
 *
 * Returns false when the customer is not ours (a shared Stripe account).
 */
export async function syncCustomer(stripeCustomerId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ workspaceId: schema.subscriptions.workspaceId })
      .from(schema.subscriptions)
      .where(eq(schema.subscriptions.stripeCustomerId, stripeCustomerId))
      .for("update");
    if (!row) return false;

    const { data } = await getStripe().subscriptions.list({
      customer: stripeCustomerId,
      status: "all",
      limit: 100,
      expand: ["data.discounts.source.coupon"],
    });
    const current = pickSubscription(data);
    if (current) {
      await tx
        .update(schema.subscriptions)
        .set(current)
        .where(eq(schema.subscriptions.workspaceId, row.workspaceId));
    }
    return true;
  });
}
