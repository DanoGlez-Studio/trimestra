import "server-only";
import { and, count, eq, gte, isNotNull, isNull, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { MONTHLY_READINGS } from "./files";

/** Automatic readings left this month, for the workspace. */
export async function readingsLeft(workspaceId: string, now = new Date()): Promise<number> {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [row] = await db
    .select({ total: count() })
    .from(schema.expenseReceipts)
    .where(
      and(
        eq(schema.expenseReceipts.workspaceId, workspaceId),
        isNotNull(schema.expenseReceipts.readAt),
        gte(schema.expenseReceipts.readAt, monthStart),
      ),
    );
  return Math.max(0, MONTHLY_READINGS - row.total);
}

/** Uploads that never became an expense. */
export async function deleteOrphanReceipts(now = new Date()): Promise<void> {
  await db
    .delete(schema.expenseReceipts)
    .where(and(isNull(schema.expenseReceipts.expenseId), lt(schema.expenseReceipts.createdAt, new Date(now.getTime() - 86_400_000))));
}

/** Whether an expense of the current workspace has its receipt. */
export async function hasReceipt(expenseId: string): Promise<boolean> {
  const { getCurrentWorkspace } = await import("@/lib/workspace");
  const { workspaceId } = await getCurrentWorkspace();
  const [row] = await db
    .select({ id: schema.expenseReceipts.id })
    .from(schema.expenseReceipts)
    .where(and(eq(schema.expenseReceipts.expenseId, expenseId), eq(schema.expenseReceipts.workspaceId, workspaceId)))
    .limit(1);
  return Boolean(row);
}
