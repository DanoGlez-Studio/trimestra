import "server-only";
import {
  and,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  like,
  lte,
  not,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db, schema } from "@/db";
import { promoCodeStatus, type PromoCode, type PromoCodeStatus } from "@/lib/billing/discounts";
import { isPremiumActive } from "@/lib/billing/premium";
import { listPromoCodes } from "@/lib/billing/promo-codes";
import { isBillingEnabled, stripeCustomerUrl } from "@/lib/billing/stripe";
import { getSubscriptionView } from "@/lib/billing/view";
import { requireAdmin } from "./access";
import { summarizeSubscriptions } from "./summary";

/**
 * Data of the internal panel. These are the only queries that read across
 * workspaces, so each one starts with `requireAdmin()`. They return how much
 * an account uses, never its invoices, clients or amounts.
 */
const { user, session, workspaceMembers, subscriptions, premiumGrants, invoices, clients, installations } = schema;

const discountColumns = {
  discountPercent: subscriptions.discountPercent,
  discountCents: subscriptions.discountCents,
  discountDuration: subscriptions.discountDuration,
  discountEndsAt: subscriptions.discountEndsAt,
};

/** Filters of the list of people, as they appear in the URL (`?plan=`). */
export const PLAN_FILTERS = {
  activas: "Suscripción activa",
  prueba: "En prueba",
  impagadas: "Con pago fallido",
  bajas: "Dadas de baja",
  premium: "Premium sin pagar",
  "sin-plan": "Sin plan",
  descuento: "Con descuento",
} as const;

export type PlanFilter = keyof typeof PLAN_FILTERS;

export const isPlanFilter = (value: unknown): value is PlanFilter =>
  typeof value === "string" && Object.hasOwn(PLAN_FILTERS, value);

const hasPremium = () =>
  and(isNotNull(premiumGrants.workspaceId), or(isNull(premiumGrants.endsAt), gt(premiumGrants.endsAt, new Date())));
const hasNoPremium = () => or(isNull(premiumGrants.workspaceId), lte(premiumGrants.endsAt, new Date()));

const FILTER_CONDITIONS: Record<PlanFilter, () => SQL | undefined> = {
  activas: () => eq(subscriptions.status, "active"),
  prueba: () => eq(subscriptions.status, "trialing"),
  impagadas: () => inArray(subscriptions.status, ["past_due", "unpaid"]),
  // Includes those who keep access until the end of what they paid.
  bajas: () => or(eq(subscriptions.status, "canceled"), eq(subscriptions.cancelAtPeriodEnd, true)),
  premium: hasPremium,
  "sin-plan": () =>
    and(
      or(isNull(subscriptions.status), inArray(subscriptions.status, ["incomplete", "incomplete_expired"])),
      hasNoPremium(),
    ),
  descuento: () =>
    and(
      isNotNull(subscriptions.discountDuration),
      or(isNull(subscriptions.discountEndsAt), gt(subscriptions.discountEndsAt, new Date())),
      not(inArray(subscriptions.status, ["canceled", "incomplete_expired"])),
    ),
};

export const USERS_LIMIT = 200;
/** An installation that has not been heard from in this time is no longer counted as active. */
export const ACTIVE_DAYS = 7;

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export async function getAdminStats() {
  await requireAdmin();
  const [[users], [recent], subs, [installs], [activeInstalls]] = await Promise.all([
    db.select({ total: count() }).from(user),
    db.select({ total: count() }).from(user).where(gte(user.createdAt, daysAgo(30))),
    db
      .select({
        status: subscriptions.status,
        planId: subscriptions.planId,
        cycle: subscriptions.cycle,
        ...discountColumns,
      })
      .from(subscriptions),
    db.select({ total: count() }).from(installations),
    db.select({ total: count() }).from(installations).where(gte(installations.lastSeenAt, daysAgo(ACTIVE_DAYS))),
  ]);
  return {
    users: users.total,
    newUsers: recent.total,
    subscriptions: summarizeSubscriptions(subs, new Date()),
    installations: installs.total,
    activeInstallations: activeInstalls.total,
  };
}

/** Newest accounts first, optionally filtered by name, email or discount code, and by plan. */
export async function getAdminUsers(search: string, filter: PlanFilter | null) {
  await requireAdmin();
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;

  const lastVisit = db
    .select({ userId: session.userId, at: sql`max(${session.updatedAt})`.mapWith(session.updatedAt).as("last_visit_at") })
    .from(session)
    .groupBy(session.userId)
    .as("last_visit");
  const invoiceCount = db
    .select({ workspaceId: invoices.workspaceId, total: count().as("invoice_total") })
    .from(invoices)
    .groupBy(invoices.workspaceId)
    .as("invoice_count");
  const clientCount = db
    .select({ workspaceId: clients.workspaceId, total: count().as("client_total") })
    .from(clients)
    .groupBy(clients.workspaceId)
    .as("client_count");

  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      lastVisitAt: lastVisit.at,
      planId: subscriptions.planId,
      cycle: subscriptions.cycle,
      status: subscriptions.status,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      trialEndsAt: subscriptions.trialEndsAt,
      promoCode: subscriptions.promoCode,
      ...discountColumns,
      premium: { workspaceId: premiumGrants.workspaceId, endsAt: premiumGrants.endsAt },
      invoices: invoiceCount.total,
      clients: clientCount.total,
    })
    .from(user)
    .leftJoin(workspaceMembers, and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.role, "owner")))
    .leftJoin(subscriptions, eq(subscriptions.workspaceId, workspaceMembers.workspaceId))
    .leftJoin(premiumGrants, eq(premiumGrants.workspaceId, workspaceMembers.workspaceId))
    .leftJoin(lastVisit, eq(lastVisit.userId, user.id))
    .leftJoin(invoiceCount, eq(invoiceCount.workspaceId, workspaceMembers.workspaceId))
    .leftJoin(clientCount, eq(clientCount.workspaceId, workspaceMembers.workspaceId))
    .where(
      and(
        search
          ? or(like(user.name, pattern), like(user.email, pattern), eq(subscriptions.promoCode, search.toUpperCase()))
          : undefined,
        filter ? FILTER_CONDITIONS[filter]() : undefined,
      ),
    )
    .orderBy(desc(user.createdAt))
    .limit(USERS_LIMIT);
  const now = new Date();
  return rows.map((row) => ({ ...row, premium: isPremiumActive(row.premium, now) ? row.premium : null }));
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>[number];

/** One account and its subscription, read live from Stripe; null when there is no such account. */
export async function getAdminUser(id: string) {
  await requireAdmin();
  const [row] = await db
    .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt, subscription: subscriptions, premium: premiumGrants })
    .from(user)
    .leftJoin(workspaceMembers, and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.role, "owner")))
    .leftJoin(subscriptions, eq(subscriptions.workspaceId, workspaceMembers.workspaceId))
    .leftJoin(premiumGrants, eq(premiumGrants.workspaceId, workspaceMembers.workspaceId))
    .where(eq(user.id, id))
    .limit(1);
  if (!row) return null;

  const { subscription, premium, ...person } = row;
  const billing = isBillingEnabled();
  return {
    ...person,
    /** Our copy, with the Stripe ids and status. Null when they never opened the checkout. */
    subscription,
    /** Null when they have none or it is over. */
    premium: isPremiumActive(premium, new Date()) ? premium : null,
    /** What the customer sees in “Plan y facturación”. Null without a subscription in force. */
    view: billing ? await getSubscriptionView(subscription) : null,
    stripeUrl: billing && subscription ? stripeCustomerUrl(subscription.stripeCustomerId) : null,
  };
}

export type AdminUserDetail = NonNullable<Awaited<ReturnType<typeof getAdminUser>>>;

/** Discount codes, newest first; null when they could not be loaded. */
export async function getAdminPromoCodes(): Promise<{ promo: PromoCode; status: PromoCodeStatus }[] | null> {
  await requireAdmin();
  if (!isBillingEnabled()) return null;
  try {
    const now = new Date();
    return (await listPromoCodes()).map((promo) => ({ promo, status: promoCodeStatus(promo, now) }));
  } catch (error) {
    console.error("[billing] codes", error);
    return null;
  }
}

export type AdminPromoCode = NonNullable<Awaited<ReturnType<typeof getAdminPromoCodes>>>[number];

export async function getAdminInstallations() {
  await requireAdmin();
  const activeSince = daysAgo(ACTIVE_DAYS);
  const rows = await db.select().from(installations).orderBy(desc(installations.lastSeenAt)).limit(200);
  return rows.map((row) => ({ ...row, active: row.lastSeenAt >= activeSince }));
}

export type AdminInstallation = Awaited<ReturnType<typeof getAdminInstallations>>[number];
