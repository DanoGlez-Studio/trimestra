import "server-only";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db, schema } from "@/db";
import { currentAgent } from "./agents/identity";
import { auth } from "./auth";
import { requireAcceptedTerms } from "./legal/acceptance";
import { billingAccessOf } from "./billing/access";
import { isDemo } from "./mode";

/** The workspace a person with several chose last (`switchWorkspace`). */
export const ACTIVE_WORKSPACE_COOKIE = "trimestra_workspace";

export interface Membership {
  workspaceId: string;
  name: string;
  role: "owner" | "editor" | "viewer";
  /**
   * Other people's workspaces can only be used while they have Pro, which
   * includes inviting people. One's own always can.
   */
  usable: boolean;
}

/** Every workspace a person belongs to, their own first. */
export const getMemberships = cache(async (userId: string): Promise<Membership[]> => {
  const rows = await db
    .select({ workspaceId: schema.workspaceMembers.workspaceId, role: schema.workspaceMembers.role, name: schema.workspaces.name })
    .from(schema.workspaceMembers)
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.workspaceMembers.workspaceId))
    .where(eq(schema.workspaceMembers.userId, userId));
  const all = await Promise.all(
    rows.map(async (row) => ({ ...row, usable: row.role === "owner" || (await billingAccessOf(row.workspaceId)).hasPro })),
  );
  return all.sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner") || a.name.localeCompare(b.name, "es"));
});

/** Id of the shared demo workspace created by `scripts/seed.ts`. */
export const DEMO_WORKSPACE_ID = "demo";

export interface CurrentWorkspace {
  workspaceId: string;
  userId: string | null;
  role: "owner" | "editor" | "viewer";
  demo: boolean;
  /** Set when an AI agent makes the request with one of the person's keys. */
  agent?: { canWrite: boolean };
}

/**
 * Resolves the workspace of the current request. This is the only place that
 * decides which data a request can see: every query in `lib/data` filters by
 * the id returned here.
 *
 * - Demo edition: everyone reads the shared demo workspace, read-only.
 * - AI agents: the workspace of the key, already checked by `/api/mcp`.
 * - Otherwise: the signed-in user's workspace; no session → 401.
 *
 * Request-time only (`connection()`), never prerendered at build time.
 */
export const getCurrentWorkspace = cache(async (): Promise<CurrentWorkspace> => {
  await connection();

  if (isDemo()) {
    return { workspaceId: DEMO_WORKSPACE_ID, userId: null, role: "viewer", demo: true };
  }

  const agent = currentAgent();
  if (agent) return agent;

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  await requireAcceptedTerms(session.user.id);

  const memberships = await getMemberships(session.user.id);
  // Only people with several workspaces have a choice to read.
  const chosen = memberships.length > 1 ? (await cookies()).get(ACTIVE_WORKSPACE_COOKIE)?.value : undefined;
  const membership =
    memberships.find((m) => m.workspaceId === chosen && m.usable) ??
    memberships.find((m) => m.role === "owner") ??
    memberships.find((m) => m.usable);
  if (!membership) throw new Error(`User ${session.user.id} has no workspace`);

  return { workspaceId: membership.workspaceId, userId: session.user.id, role: membership.role, demo: false };
});
