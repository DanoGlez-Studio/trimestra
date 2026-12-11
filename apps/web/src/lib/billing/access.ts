import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import { getCurrentWorkspace } from "@/lib/workspace";
import { isBillingEnabled } from "./stripe";
import { allowsWriting } from "./subscription";

export type SubscriptionRow = typeof schema.subscriptions.$inferSelect;

export interface BillingAccess {
  /** Whether this installation sells plans at all. */
  enabled: boolean;
  /** False: the workspace can read and download its data, but not change it. */
  canWrite: boolean;
  subscription: SubscriptionRow | null;
}

/** Subscription of the current workspace. Only the hosted edition restricts anything. */
export const getBillingAccess = cache(async (): Promise<BillingAccess> => {
  const { workspaceId } = await getCurrentWorkspace();
  if (!isBillingEnabled()) return { enabled: false, canWrite: true, subscription: null };

  const [row] = await db
    .select()
    .from(schema.subscriptions)
    .where(eq(schema.subscriptions.workspaceId, workspaceId))
    .limit(1);
  return { enabled: true, canWrite: allowsWriting(row?.status), subscription: row ?? null };
});
