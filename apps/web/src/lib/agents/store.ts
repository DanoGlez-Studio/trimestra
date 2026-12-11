import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * The key with this hash and the role its person has now. The join with the
 * members ties the key to its workspace: without a membership it finds nothing.
 */
export async function findToken(tokenHash: string) {
  const { agentTokens, workspaceMembers } = schema;
  const [row] = await db
    .select({
      id: agentTokens.id,
      workspaceId: agentTokens.workspaceId,
      userId: agentTokens.userId,
      scope: agentTokens.scope,
      expiresAt: agentTokens.expiresAt,
      lastUsedAt: agentTokens.lastUsedAt,
      role: workspaceMembers.role,
    })
    .from(agentTokens)
    .innerJoin(
      workspaceMembers,
      and(eq(workspaceMembers.workspaceId, agentTokens.workspaceId), eq(workspaceMembers.userId, agentTokens.userId)),
    )
    .where(eq(agentTokens.tokenHash, tokenHash))
    .limit(1);
  return row;
}

export async function markUsed(id: string, at: Date): Promise<void> {
  await db.update(schema.agentTokens).set({ lastUsedAt: at }).where(eq(schema.agentTokens.id, id));
}
