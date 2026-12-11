"use server";

import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin/access";
import { keepsCharging, premiumEnd } from "@/lib/billing/premium";
import { getToday } from "@/lib/data";
import { ActionError, runAction, type ActionResult } from "./common";

/**
 * Premium access that an administrator gives for free. Like the rest of the
 * panel, every action starts with `requireAdmin()`: a server action can be
 * called by anyone, whether or not they can see its button.
 */

/** The workspace that this person owns. */
async function getOwnedWorkspace(userId: string) {
  const [row] = await db
    .select({ workspaceId: schema.workspaceMembers.workspaceId, subscription: schema.subscriptions })
    .from(schema.workspaceMembers)
    .leftJoin(schema.subscriptions, eq(schema.subscriptions.workspaceId, schema.workspaceMembers.workspaceId))
    .where(and(eq(schema.workspaceMembers.userId, userId), eq(schema.workspaceMembers.role, "owner")))
    .limit(1);
  if (!row) throw new ActionError("No encontramos esa cuenta.");
  return row;
}

/** Gives premium access through `lastDay` (ISO), or with no end when it is null. Replaces the one it had. */
export async function adminGrantPremium(userId: string, lastDay: string | null): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();
    const end = premiumEnd(lastDay, getToday());
    if ("problem" in end) throw new ActionError(end.problem);
    const { workspaceId, subscription } = await getOwnedWorkspace(String(userId));
    if (keepsCharging(subscription)) {
      throw new ActionError("Tiene una suscripción en marcha y se le seguiría cobrando. Dale de baja primero.");
    }
    await db
      .insert(schema.premiumGrants)
      .values({ workspaceId, endsAt: end.endsAt })
      .onDuplicateKeyUpdate({ set: { endsAt: end.endsAt } });
    return undefined;
  });
}

export async function adminRevokePremium(userId: string): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();
    const { workspaceId } = await getOwnedWorkspace(String(userId));
    await db.delete(schema.premiumGrants).where(eq(schema.premiumGrants.workspaceId, workspaceId));
    return undefined;
  });
}
