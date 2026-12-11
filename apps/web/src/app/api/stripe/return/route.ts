import { redirect } from "next/navigation";
import { getBillingAccess } from "@/lib/billing/access";
import { syncCustomer } from "@/lib/billing/sync";

/**
 * Where Stripe sends people back after paying or leaving the portal. It syncs
 * right away, so the app does not depend on the webhook arriving first.
 */
export async function GET() {
  const { subscription } = await getBillingAccess();
  if (subscription) {
    try {
      await syncCustomer(subscription.stripeCustomerId);
    } catch (error) {
      // The webhook will do it.
      console.error("[billing] return", error);
    }
  }
  redirect("/app/suscripcion");
}
