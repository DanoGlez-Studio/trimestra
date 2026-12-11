import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentWorkspace } from "@/lib/workspace";

export interface AgentToken {
  id: string;
  name: string;
  hint: string;
  scope: "read" | "write";
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date;
  expired: boolean;
}

/** Keys of the signed-in person in this workspace, newest first. Never the keys themselves. */
export async function getAgentTokens(): Promise<AgentToken[]> {
  const { workspaceId, userId, agent } = await getCurrentWorkspace();
  if (!userId || agent) return [];
  const { agentTokens } = schema;
  const rows = await db
    .select({
      id: agentTokens.id,
      name: agentTokens.name,
      hint: agentTokens.hint,
      scope: agentTokens.scope,
      createdAt: agentTokens.createdAt,
      lastUsedAt: agentTokens.lastUsedAt,
      expiresAt: agentTokens.expiresAt,
    })
    .from(agentTokens)
    .where(and(eq(agentTokens.userId, userId), eq(agentTokens.workspaceId, workspaceId)))
    .orderBy(desc(agentTokens.createdAt));
  const now = new Date();
  return rows.map((row) => ({ ...row, expired: row.expiresAt <= now }));
}
