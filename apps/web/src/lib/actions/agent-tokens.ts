"use server";

import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { expiryFrom, generateToken } from "@/lib/agents/tokens";
import { ActionError, fieldErrorsOf, requirePerson, runAction, type ActionResult } from "./common";
import { agentTokenInput, type AgentTokenInput } from "./schemas";

/* Keys for AI agents. Each person manages their own, always from the web. */

const MAX_TOKENS = 20;

/** Creates a key and returns it. It cannot be seen again: only its hash is saved. */
export async function createAgentToken(input: AgentTokenInput): Promise<ActionResult<{ token: string }>> {
  const parsed = agentTokenInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(parsed.error) };
  return runAction(async () => {
    const { workspaceId, userId, role } = await requirePerson();
    const { name, scope, days } = parsed.data;
    if (scope === "write" && role === "viewer") {
      throw new ActionError("Tu acceso a este espacio es de solo lectura, así que la clave también tiene que serlo.");
    }

    const { agentTokens } = schema;
    const mine = and(eq(agentTokens.userId, userId), eq(agentTokens.workspaceId, workspaceId));
    const [{ total }] = await db.select({ total: count() }).from(agentTokens).where(mine);
    if (total >= MAX_TOKENS) throw new ActionError(`Ya tienes ${MAX_TOKENS} claves. Elimina alguna que no uses.`);

    const { token, tokenHash, hint } = generateToken();
    await db
      .insert(agentTokens)
      .values({ workspaceId, userId, name, scope, tokenHash, hint, expiresAt: expiryFrom(new Date(), days) });
    revalidatePath("/app/ajustes");
    return { token };
  });
}

/** Revokes a key: the agent that uses it loses access at once. */
export async function revokeAgentToken(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId, userId } = await requirePerson();
    const { agentTokens } = schema;
    const [result] = await db
      .delete(agentTokens)
      .where(and(eq(agentTokens.id, id), eq(agentTokens.userId, userId), eq(agentTokens.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("La clave no existe o ya estaba eliminada.");
    revalidatePath("/app/ajustes");
    return undefined;
  });
}
