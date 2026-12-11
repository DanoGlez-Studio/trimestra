import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db, schema } from "@/db";
import { DEFAULT_CLIENT_ID } from "@/components/portal/theme";
import { isDemo } from "@/lib/mode";
import { DEMO_WORKSPACE_ID } from "@/lib/workspace";
import { hashPortalToken, isPortalToken, PORTAL_COOKIE } from "./tokens";

/** Who is looking at the portal: one client of one workspace, never more. */
export interface PortalViewer {
  workspaceId: string;
  clientId: string;
  /** The address the client is known by, recorded when they answer a quote. */
  email: string;
  demo: boolean;
}

/**
 * The client of this request, from the portal cookie. In the demo anybody can
 * look at the sample clients, chosen with `?cliente=`.
 */
export const getPortalViewer = cache(async (demoClient?: string): Promise<PortalViewer | null> => {
  await connection();
  if (isDemo()) {
    return { workspaceId: DEMO_WORKSPACE_ID, clientId: demoClient?.trim() || DEFAULT_CLIENT_ID, email: "", demo: true };
  }
  const token = (await cookies()).get(PORTAL_COOKIE)?.value;
  if (!token || !isPortalToken(token)) return null;

  const [row] = await db
    .select({
      workspaceId: schema.portalSessions.workspaceId,
      clientId: schema.portalSessions.clientId,
      email: schema.clients.email,
    })
    .from(schema.portalSessions)
    // The client must still belong to the workspace of the session.
    .innerJoin(
      schema.clients,
      and(eq(schema.clients.id, schema.portalSessions.clientId), eq(schema.clients.workspaceId, schema.portalSessions.workspaceId)),
    )
    .where(and(eq(schema.portalSessions.tokenHash, hashPortalToken(token)), gt(schema.portalSessions.expiresAt, new Date())))
    .limit(1);
  return row ? { ...row, demo: false } : null;
});

/** `?cliente=` only in the demo: elsewhere the cookie says who the client is. */
export function portalHref(viewer: PortalViewer, path: string, params: Record<string, string> = {}): string {
  const query = new URLSearchParams({ ...(viewer.demo ? { cliente: viewer.clientId } : {}), ...params }).toString();
  return query ? `${path}?${query}` : path;
}
