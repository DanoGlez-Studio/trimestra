import "server-only";
import { and, eq } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import { planHasTemplates } from "@/components/billing/plans";
import { isListedEmail } from "@/lib/admin/emails";
import { getCurrentWorkspace } from "@/lib/workspace";
import { isBillingEnabled } from "./stripe";
import { allowsWriting } from "./subscription";

export type SubscriptionRow = typeof schema.subscriptions.$inferSelect;

export interface BillingAccess {
  /** Whether this installation sells plans at all. */
  enabled: boolean;
  /** False: the workspace can read and download its data, but not change it. */
  canWrite: boolean;
  /** Whether its invoices and quotes can have their own design. */
  canCustomizeDocuments: boolean;
  /** Everything included without paying: the workspace of someone who runs the service. */
  complimentary: boolean;
  subscription: SubscriptionRow | null;
}

/**
 * Whether the workspace belongs to an administrator (`ADMIN_EMAILS`). It looks at
 * the owner and not at the session, so it also holds for their AI agents. The
 * address must be confirmed because anyone can sign up with somebody else's.
 */
async function isOwnedByAdmin(workspaceId: string): Promise<boolean> {
  if (!process.env.ADMIN_EMAILS) return false;
  const owners = await db
    .select({ email: schema.user.email })
    .from(schema.workspaceMembers)
    .innerJoin(schema.user, eq(schema.user.id, schema.workspaceMembers.userId))
    .where(
      and(
        eq(schema.workspaceMembers.workspaceId, workspaceId),
        eq(schema.workspaceMembers.role, "owner"),
        eq(schema.user.emailVerified, true),
      ),
    );
  return owners.some(({ email }) => isListedEmail(email, process.env.ADMIN_EMAILS));
}

/** Subscription of the current workspace. Only the hosted edition restricts anything. */
export const getBillingAccess = cache(async (): Promise<BillingAccess> => {
  const { workspaceId } = await getCurrentWorkspace();
  if (!isBillingEnabled()) {
    return { enabled: false, canWrite: true, canCustomizeDocuments: true, complimentary: false, subscription: null };
  }

  const [[row], complimentary] = await Promise.all([
    db.select().from(schema.subscriptions).where(eq(schema.subscriptions.workspaceId, workspaceId)).limit(1),
    isOwnedByAdmin(workspaceId),
  ]);
  const canWrite = complimentary || allowsWriting(row?.status);
  return {
    enabled: true,
    canWrite,
    canCustomizeDocuments: complimentary || (canWrite && planHasTemplates(row?.planId)),
    complimentary,
    subscription: row ?? null,
  };
});
