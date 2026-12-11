import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db, schema } from "@/db";
import { currentAgent } from "./agents/identity";
import { auth } from "./auth";
import { requireAcceptedTerms } from "./legal/acceptance";
import { isDemo } from "./mode";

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

  const [membership] = await db
    .select({ workspaceId: schema.workspaceMembers.workspaceId, role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .where(eq(schema.workspaceMembers.userId, session.user.id))
    .limit(1);
  if (!membership) throw new Error(`User ${session.user.id} has no workspace`);

  return { workspaceId: membership.workspaceId, userId: session.user.id, role: membership.role, demo: false };
});
