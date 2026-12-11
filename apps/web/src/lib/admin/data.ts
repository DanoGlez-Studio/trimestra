import "server-only";
import { and, count, desc, eq, gte, like, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "./access";
import { summarizeSubscriptions } from "./summary";

/**
 * Data of the internal panel. These are the only queries that read across
 * workspaces, so each one starts with `requireAdmin()`. They return how much
 * an account uses, never its invoices, clients or amounts.
 */
const { user, session, workspaceMembers, subscriptions, invoices, clients, installations } = schema;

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
      .select({ status: subscriptions.status, planId: subscriptions.planId, cycle: subscriptions.cycle })
      .from(subscriptions),
    db.select({ total: count() }).from(installations),
    db.select({ total: count() }).from(installations).where(gte(installations.lastSeenAt, daysAgo(ACTIVE_DAYS))),
  ]);
  return {
    users: users.total,
    newUsers: recent.total,
    subscriptions: summarizeSubscriptions(subs),
    installations: installs.total,
    activeInstallations: activeInstalls.total,
  };
}

/** Newest accounts first, optionally filtered by name or email. */
export async function getAdminUsers(search: string) {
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

  return db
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
      invoices: invoiceCount.total,
      clients: clientCount.total,
    })
    .from(user)
    .leftJoin(workspaceMembers, and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.role, "owner")))
    .leftJoin(subscriptions, eq(subscriptions.workspaceId, workspaceMembers.workspaceId))
    .leftJoin(lastVisit, eq(lastVisit.userId, user.id))
    .leftJoin(invoiceCount, eq(invoiceCount.workspaceId, workspaceMembers.workspaceId))
    .leftJoin(clientCount, eq(clientCount.workspaceId, workspaceMembers.workspaceId))
    .where(search ? or(like(user.name, pattern), like(user.email, pattern)) : undefined)
    .orderBy(desc(user.createdAt))
    .limit(USERS_LIMIT);
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>[number];

export async function getAdminInstallations() {
  await requireAdmin();
  const activeSince = daysAgo(ACTIVE_DAYS);
  const rows = await db.select().from(installations).orderBy(desc(installations.lastSeenAt)).limit(200);
  return rows.map((row) => ({ ...row, active: row.lastSeenAt >= activeSince }));
}

export type AdminInstallation = Awaited<ReturnType<typeof getAdminInstallations>>[number];
