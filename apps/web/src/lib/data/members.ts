import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentWorkspace } from "@/lib/workspace";

export interface MemberView {
  userId: string;
  name: string;
  email: string;
  role: "owner" | "editor" | "viewer";
}

export interface InvitationView {
  id: string;
  email: string;
  role: "editor" | "viewer";
  expiresAt: string;
}

/** People with access to the current workspace, and invitations still valid. */
export async function getMembers(): Promise<{ members: MemberView[]; invitations: InvitationView[] }> {
  const { workspaceId } = await getCurrentWorkspace();
  const [members, invitations] = await Promise.all([
    db
      .select({ userId: schema.user.id, name: schema.user.name, email: schema.user.email, role: schema.workspaceMembers.role })
      .from(schema.workspaceMembers)
      .innerJoin(schema.user, eq(schema.user.id, schema.workspaceMembers.userId))
      .where(eq(schema.workspaceMembers.workspaceId, workspaceId)),
    db
      .select()
      .from(schema.workspaceInvitations)
      .where(and(eq(schema.workspaceInvitations.workspaceId, workspaceId), gt(schema.workspaceInvitations.expiresAt, new Date()))),
  ]);
  return {
    members: members.sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner") || a.name.localeCompare(b.name, "es")),
    invitations: invitations.map(({ id, email, role, expiresAt }) => ({ id, email, role, expiresAt: expiresAt.toISOString() })),
  };
}
