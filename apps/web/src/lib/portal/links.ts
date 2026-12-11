import "server-only";
import { db, schema } from "@/db";
import { hashPortalToken, newPortalToken, portalUrl } from "./tokens";

/** Saves a new way into the portal for a client and returns its address. */
export async function createPortalLink(workspaceId: string, clientId: string, expiresAt: Date): Promise<string> {
  const token = newPortalToken();
  await db.insert(schema.portalLinks).values({ workspaceId, clientId, tokenHash: hashPortalToken(token), expiresAt });
  return portalUrl(`/portal/enlace/${token}`);
}
