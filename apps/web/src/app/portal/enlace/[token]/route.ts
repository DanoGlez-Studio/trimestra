import { and, eq, lt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { billingAccessOf } from "@/lib/billing/access";
import { daysFrom, hashPortalToken, isPortalToken, newPortalToken, PORTAL_COOKIE, portalUrl, SESSION_DAYS } from "@/lib/portal/tokens";

/**
 * Opens the portal from a link: checks it, starts a session in this browser and
 * goes to the client's documents. An expired link leads to the page where a
 * new one can be asked for.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const now = new Date();
  const [link] = isPortalToken(token)
    ? await db
        .select({ workspaceId: schema.portalLinks.workspaceId, clientId: schema.portalLinks.clientId, expiresAt: schema.portalLinks.expiresAt })
        .from(schema.portalLinks)
        .innerJoin(
          schema.clients,
          and(eq(schema.clients.id, schema.portalLinks.clientId), eq(schema.clients.workspaceId, schema.portalLinks.workspaceId)),
        )
        .where(eq(schema.portalLinks.tokenHash, hashPortalToken(token)))
        .limit(1)
    : [];

  if (!link || link.expiresAt <= now || !(await billingAccessOf(link.workspaceId)).canUsePortal) {
    const params = new URLSearchParams({ enlace: "caducado", ...(link ? { espacio: link.workspaceId } : {}) });
    return NextResponse.redirect(portalUrl(`/portal?${params}`));
  }

  const session = newPortalToken();
  const expiresAt = daysFrom(now, SESSION_DAYS);
  await db.insert(schema.portalSessions).values({
    workspaceId: link.workspaceId,
    clientId: link.clientId,
    tokenHash: hashPortalToken(session),
    expiresAt,
  });
  // Housekeeping: old sessions of this client.
  await db
    .delete(schema.portalSessions)
    .where(and(eq(schema.portalSessions.clientId, link.clientId), lt(schema.portalSessions.expiresAt, now)));

  const response = NextResponse.redirect(portalUrl("/portal/documentos"));
  response.cookies.set(PORTAL_COOKIE, session, {
    httpOnly: true,
    secure: portalUrl("").startsWith("https:"),
    sameSite: "lax",
    path: "/portal",
    expires: expiresAt,
  });
  // The token stays out of the history and of what the next page sends as referrer.
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
