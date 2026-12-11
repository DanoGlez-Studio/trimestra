import "server-only";
import type Stripe from "stripe";
import { cycleLabel, PLANS } from "@/components/billing/plans";
import type { SubscriptionInvoiceRow, SubscriptionStatus, SubscriptionView } from "@/components/billing/subscription-view";
import type { SubscriptionRow } from "./access";
import { currentDiscountLabel } from "./discounts";
import { getStripe } from "./stripe";
import { isEnded } from "./subscription";

const STATUS: Record<string, SubscriptionStatus> = { trialing: "trial", active: "active", past_due: "past_due" };

const isoDate = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(date);

function describePaymentMethod(method: Stripe.PaymentMethod): string {
  if (method.card) {
    const { last4, exp_month, exp_year } = method.card;
    return `Tarjeta terminada en ${last4} · caduca ${String(exp_month).padStart(2, "0")}/${String(exp_year).slice(-2)}`;
  }
  if (method.sepa_debit) return `Cuenta bancaria terminada en ${method.sepa_debit.last4}`;
  return "Método de pago guardado";
}

async function getPaymentMethod(row: SubscriptionRow): Promise<string | null> {
  const subscription = await getStripe().subscriptions.retrieve(row.stripeSubscriptionId!, {
    expand: ["default_payment_method", "customer.invoice_settings.default_payment_method"],
  });
  const customer = subscription.customer as Stripe.Customer;
  const method = subscription.default_payment_method ?? customer.invoice_settings?.default_payment_method;
  return method && typeof method === "object" ? describePaymentMethod(method) : null;
}

async function getInvoices(row: SubscriptionRow): Promise<SubscriptionInvoiceRow[]> {
  const { data } = await getStripe().invoices.list({ customer: row.stripeCustomerId, limit: 24 });
  const concept = row.planId && row.cycle ? `Trimestra ${PLANS[row.planId].name} ${cycleLabel(row.cycle)}` : "Suscripción";
  return data
    .filter((invoice) => invoice.status !== "draft" && invoice.status !== "void")
    .map((invoice) => {
      const date = isoDate(new Date(invoice.created * 1000));
      return {
        id: invoice.id,
        number: invoice.number ?? "—",
        concept: invoice.lines.data[0]?.description ?? concept,
        totalCents: invoice.total,
        date,
        pdfUrl: invoice.invoice_pdf ?? null,
      };
    });
}

/**
 * Real subscription for the “Plan y facturación” screen; null when there is
 * none or it ended. Card and invoices come live from Stripe: if it does not
 * answer, the rest of the screen still works.
 */
export async function getSubscriptionView(row: SubscriptionRow | null): Promise<SubscriptionView | null> {
  if (!row?.planId || !row.cycle || !row.stripeSubscriptionId || isEnded(row.status)) return null;

  const logged = (error: unknown) => {
    console.error("[billing] view", error);
    return null;
  };
  const [paymentMethod, invoices] = await Promise.all([
    getPaymentMethod(row).catch(logged),
    getInvoices(row).catch(logged),
  ]);
  const periodEnd = isoDate(row.currentPeriodEnd ?? new Date());
  return {
    planId: row.planId,
    cycle: row.cycle,
    status: STATUS[row.status ?? ""] ?? "ended",
    cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    periodEnd,
    trialEndsAt: row.trialEndsAt ? isoDate(row.trialEndsAt) : periodEnd,
    discount: currentDiscountLabel(row, new Date()),
    usage: null,
    paymentMethod,
    invoices,
  };
}
