"use server";

import { and, count, eq, gt, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { PLANS } from "@/components/billing/plans";
import { auth } from "@/lib/auth";
import { billingAccessOf, getBillingAccess } from "@/lib/billing/access";
import { getProfile } from "@/lib/data";
import { sendEmail } from "@/lib/email";
import { adviserInvitationEmail } from "@/lib/emails/templates";
import {
  hashInvitationToken,
  INVITATION_DAYS,
  isInvitationToken,
  newInvitationToken,
  normalizeEmail,
  ROLE_DESCRIPTION,
  ROLE_LABEL,
} from "@/lib/members/invitations";
import { daysFrom, portalUrl } from "@/lib/portal/tokens";
import { ACTIVE_WORKSPACE_COOKIE, getMemberships } from "@/lib/workspace";
import { ActionError, requireOwner, requirePerson, runAction, type ActionResult } from "./common";

/* People with access to a workspace (Pro): invitations, roles and switching between workspaces. */

const role = z.enum(["editor", "viewer"]);

/** Owner and people with access, counting invitations not yet accepted. */
async function seatsInUse(workspaceId: string, now: Date): Promise<number> {
  const [[members], [pending]] = await Promise.all([
    db.select({ total: count() }).from(schema.workspaceMembers).where(eq(schema.workspaceMembers.workspaceId, workspaceId)),
    db
      .select({ total: count() })
      .from(schema.workspaceInvitations)
      .where(and(eq(schema.workspaceInvitations.workspaceId, workspaceId), gt(schema.workspaceInvitations.expiresAt, now))),
  ]);
  return members.total + pending.total;
}

/** Emails an invitation to join this workspace. Only its owner can, and only with Pro. */
export async function inviteMember(input: { email: string; role: "editor" | "viewer" }): Promise<ActionResult> {
  const parsed = z.object({ email: z.email("Escribe un email válido.").max(255), role }).safeParse({ ...input, email: input.email.trim() });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos.", fieldErrors: { email: parsed.error.issues[0]?.message ?? "" } };
  return runAction(async () => {
    const { workspaceId } = await requireOwner();
    const access = await getBillingAccess();
    if (!access.hasPro) throw new ActionError("Invitar a otras personas está en el plan Pro.");
    const email = normalizeEmail(parsed.data.email);
    const now = new Date();

    const [member] = await db
      .select({ id: schema.user.id })
      .from(schema.workspaceMembers)
      .innerJoin(schema.user, eq(schema.user.id, schema.workspaceMembers.userId))
      .where(and(eq(schema.workspaceMembers.workspaceId, workspaceId), eq(schema.user.email, email)))
      .limit(1);
    if (member) throw new ActionError("Esa persona ya tiene acceso.");

    // A new invitation to the same address replaces the previous one.
    await db
      .delete(schema.workspaceInvitations)
      .where(and(eq(schema.workspaceInvitations.workspaceId, workspaceId), eq(schema.workspaceInvitations.email, email)));
    const seats = access.subscription?.planId ? PLANS[access.subscription.planId].seats : PLANS.pro.seats;
    if ((await seatsInUse(workspaceId, now)) >= seats) {
      throw new ActionError(`Tu plan incluye ${seats} personas contándote a ti. Quita a alguien o una invitación pendiente.`);
    }

    const token = newInvitationToken();
    await db.insert(schema.workspaceInvitations).values({
      workspaceId,
      email,
      role: parsed.data.role,
      tokenHash: hashInvitationToken(token),
      expiresAt: daysFrom(now, INVITATION_DAYS),
    });
    const profile = await getProfile();
    await sendEmail({
      to: email,
      replyTo: profile.email || undefined,
      ...adviserInvitationEmail({
        ownerName: profile.name,
        permissions: [{ label: "Permiso", value: `${ROLE_LABEL[parsed.data.role]}. ${ROLE_DESCRIPTION[parsed.data.role]}` }],
        daysValid: INVITATION_DAYS,
        url: portalUrl(`/invitacion/${token}`),
      }),
    });
    revalidatePath("/app/ajustes");
    return undefined;
  });
}

export async function revokeInvitation(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireOwner();
    await db
      .delete(schema.workspaceInvitations)
      .where(and(eq(schema.workspaceInvitations.id, id), eq(schema.workspaceInvitations.workspaceId, workspaceId)));
    revalidatePath("/app/ajustes");
    return undefined;
  });
}

/** Takes away someone's access. Their AI agent keys for this workspace go too. */
export async function removeMember(userId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireOwner();
    const where = and(
      eq(schema.workspaceMembers.workspaceId, workspaceId),
      eq(schema.workspaceMembers.userId, userId),
      ne(schema.workspaceMembers.role, "owner"),
    );
    const [result] = await db.delete(schema.workspaceMembers).where(where);
    if (result.affectedRows === 0) throw new ActionError("Esa persona no tiene acceso.");
    await db
      .delete(schema.agentTokens)
      .where(and(eq(schema.agentTokens.workspaceId, workspaceId), eq(schema.agentTokens.userId, userId)));
    revalidatePath("/app/ajustes");
    return undefined;
  });
}

export async function changeMemberRole(userId: string, next: "editor" | "viewer"): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireOwner();
    const [result] = await db
      .update(schema.workspaceMembers)
      .set({ role: role.parse(next) })
      .where(
        and(
          eq(schema.workspaceMembers.workspaceId, workspaceId),
          eq(schema.workspaceMembers.userId, userId),
          ne(schema.workspaceMembers.role, "owner"),
        ),
      );
    if (result.affectedRows === 0) throw new ActionError("Esa persona no tiene acceso.");
    revalidatePath("/app/ajustes");
    return undefined;
  });
}

/**
 * Joins the workspace of an invitation. It must be accepted with an account
 * of the invited address, so a forwarded email does not let anyone else in.
 */
export async function acceptInvitation(token: string): Promise<ActionResult<{ workspaceId: string }>> {
  return runAction(async () => {
    if (!isInvitationToken(token)) throw new ActionError("La invitación no es válida.");
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) throw new ActionError("Entra en tu cuenta para aceptar la invitación.");
    const [invitation] = await db
      .select()
      .from(schema.workspaceInvitations)
      .where(eq(schema.workspaceInvitations.tokenHash, hashInvitationToken(token)))
      .limit(1);
    if (!invitation || invitation.expiresAt <= new Date()) throw new ActionError("La invitación ha caducado. Pide otra.");
    if (normalizeEmail(session.user.email) !== invitation.email) {
      throw new ActionError(`Esta invitación es para ${invitation.email}. Entra con esa cuenta.`);
    }
    if (!(await billingAccessOf(invitation.workspaceId)).hasPro) throw new ActionError("Esta cuenta ya no admite invitados.");

    await db
      .insert(schema.workspaceMembers)
      .ignore()
      .values({ workspaceId: invitation.workspaceId, userId: session.user.id, role: invitation.role });
    await db.delete(schema.workspaceInvitations).where(eq(schema.workspaceInvitations.id, invitation.id));
    (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, invitation.workspaceId, { httpOnly: true, sameSite: "lax", path: "/" });
    return { workspaceId: invitation.workspaceId };
  });
}

/** Changes the workspace this browser works in. */
export async function switchWorkspace(workspaceId: string): Promise<void> {
  const { userId } = await requirePerson();
  const memberships = await getMemberships(userId);
  if (memberships.some((m) => m.workspaceId === workspaceId && m.usable)) {
    (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, workspaceId, { httpOnly: true, sameSite: "lax", path: "/" });
  }
  redirect("/app");
}

/** Leaves a workspace one was invited to. */
export async function leaveWorkspace(workspaceId: string): Promise<void> {
  const { userId } = await requirePerson();
  await db
    .delete(schema.workspaceMembers)
    .where(
      and(
        eq(schema.workspaceMembers.workspaceId, workspaceId),
        eq(schema.workspaceMembers.userId, userId),
        ne(schema.workspaceMembers.role, "owner"),
      ),
    );
  (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
  redirect("/app");
}
