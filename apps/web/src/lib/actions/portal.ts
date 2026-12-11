"use server";

import { formatDate } from "@trimestra/core";
import { and, eq, gt, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { getBillingAccess } from "@/lib/billing/access";
import { getToday } from "@/lib/data";
import { sendEmail } from "@/lib/email";
import { portalAccessEmail, quoteAcceptedEmail, quoteRejectedEmail } from "@/lib/emails/templates";
import { isDemo } from "@/lib/mode";
import { portalWorkspace, getPortalData } from "@/lib/portal/data";
import { createPortalLink } from "@/lib/portal/links";
import { getPortalViewer } from "@/lib/portal/session";
import {
  ACCESS_EMAIL_PAUSE_SECONDS,
  ACCESS_LINK_MINUTES,
  daysFrom,
  hashPortalToken,
  isPortalToken,
  minutesFrom,
  PORTAL_COOKIE,
  PORTAL_LINK_DAYS,
  portalUrl,
} from "@/lib/portal/tokens";
import { ActionError, DEMO_ERROR, requireWritableWorkspace, runAction, type ActionResult } from "./common";

/* The client portal: what clients do there, and the link the freelancer shares. */

const NO_PORTAL = "Tu plan no incluye el portal de clientes.";

/** For the freelancer: a link that lets this client into the portal, to send it however they like. */
export async function createClientPortalLink(clientId: string): Promise<ActionResult<{ url: string; days: number }>> {
  return runAction(async () => {
    const { workspaceId, agent } = await requireWritableWorkspace();
    if (agent) throw new ActionError("Un agente de IA no puede crear enlaces al portal.");
    if (!(await getBillingAccess()).canUsePortal) throw new ActionError(NO_PORTAL);
    const [client] = await db
      .select({ id: schema.clients.id })
      .from(schema.clients)
      .where(and(eq(schema.clients.id, clientId), eq(schema.clients.workspaceId, workspaceId)))
      .limit(1);
    if (!client) throw new ActionError("El cliente no existe.");
    const days = PORTAL_LINK_DAYS.copied;
    return { url: await createPortalLink(workspaceId, clientId, daysFrom(new Date(), days)), days };
  });
}

/**
 * Sends an access link to the clients of the workspace with that address. The
 * answer is the same whether the address is known or not, so nobody can find
 * out who is a client.
 */
export async function requestPortalLink(workspaceId: string, email: string): Promise<ActionResult> {
  return runAction(async () => {
    if (isDemo()) throw new ActionError(DEMO_ERROR);
    const address = z.email().max(255).safeParse(email.trim());
    if (!address.success) throw new ActionError("Escribe un email válido.");
    const profile = await portalWorkspace(workspaceId);
    if (!profile) return undefined;

    const clients = await db
      .select({ id: schema.clients.id, email: schema.clients.email })
      .from(schema.clients)
      .where(and(eq(schema.clients.workspaceId, workspaceId), eq(schema.clients.email, address.data)))
      .limit(5);
    const now = new Date();
    for (const client of clients) {
      const [recent] = await db
        .select({ id: schema.portalLinks.id })
        .from(schema.portalLinks)
        .where(
          and(
            eq(schema.portalLinks.clientId, client.id),
            gt(schema.portalLinks.createdAt, new Date(now.getTime() - ACCESS_EMAIL_PAUSE_SECONDS * 1000)),
          ),
        )
        .limit(1);
      if (recent) continue;
      const url = await createPortalLink(workspaceId, client.id, minutesFrom(now, ACCESS_LINK_MINUTES));
      const message = portalAccessEmail(profile, { url, minutes: ACCESS_LINK_MINUTES });
      await sendEmail({ to: client.email, replyTo: profile.email || undefined, ...message });
    }
    return undefined;
  });
}

const answer = z.object({
  quoteId: z.string().min(1).max(64),
  accept: z.boolean(),
  comment: z.string().trim().max(1000, "El comentario puede tener hasta 1.000 caracteres."),
});

/** The client accepts or rejects a quote sent to them. The freelancer gets an email. */
export async function respondToQuote(input: z.input<typeof answer>): Promise<ActionResult> {
  const parsed = answer.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa tu respuesta." };
  const { quoteId, accept, comment } = parsed.data;

  return runAction(async () => {
    const viewer = await getPortalViewer();
    if (!viewer) throw new ActionError("Tu sesión ha caducado. Entra de nuevo desde el enlace de tu correo.");
    if (viewer.demo) throw new ActionError(DEMO_ERROR);
    const data = await getPortalData(viewer);
    const quote = data?.quotes.find((item) => item.id === quoteId);
    if (!data || !quote) throw new ActionError("El presupuesto no existe.");
    if (quote.status !== "sent") throw new ActionError("Este presupuesto ya tiene respuesta.");
    if (quote.validUntil < getToday()) throw new ActionError(`Este presupuesto caducó el ${formatDate(quote.validUntil)}. Pide uno nuevo.`);

    const [result] = await db
      .update(schema.quotes)
      .set({ status: accept ? "accepted" : "rejected", respondedAt: new Date(), respondedBy: viewer.email, clientComment: comment || null })
      // Only if nobody answered in the meantime.
      .where(and(eq(schema.quotes.id, quoteId), eq(schema.quotes.workspaceId, viewer.workspaceId), eq(schema.quotes.status, "sent")));
    if (result.affectedRows === 0) throw new ActionError("Este presupuesto ya tiene respuesta.");

    await notifyOwners(viewer.workspaceId, {
      number: quote.number,
      clientName: data.client.name,
      total: quote.totals.total,
      comment: comment || undefined,
      url: portalUrl("/app/presupuestos"),
    }, accept);
    revalidatePath("/portal", "layout");
    return undefined;
  });
}

async function notifyOwners(workspaceId: string, p: Parameters<typeof quoteAcceptedEmail>[0], accepted: boolean) {
  const owners = await db
    .select({ email: schema.user.email })
    .from(schema.workspaceMembers)
    .innerJoin(schema.user, eq(schema.user.id, schema.workspaceMembers.userId))
    .where(and(eq(schema.workspaceMembers.workspaceId, workspaceId), inArray(schema.workspaceMembers.role, ["owner", "editor"])));
  const message = accepted ? quoteAcceptedEmail(p) : quoteRejectedEmail(p);
  for (const { email } of owners) {
    try {
      await sendEmail({ to: email, ...message });
    } catch (error) {
      // The answer is saved: a failed notice must not undo it.
      console.error("[portal] quote notice not sent", error);
    }
  }
}

/** Ends the client's session in this browser. */
export async function signOutPortal(): Promise<void> {
  const store = await cookies();
  const token = store.get(PORTAL_COOKIE)?.value;
  const viewer = await getPortalViewer();
  if (token && isPortalToken(token)) {
    await db.delete(schema.portalSessions).where(eq(schema.portalSessions.tokenHash, hashPortalToken(token)));
  }
  store.delete({ name: PORTAL_COOKIE, path: "/portal" });
  redirect(viewer && !viewer.demo ? `/portal?espacio=${encodeURIComponent(viewer.workspaceId)}` : "/portal");
}
