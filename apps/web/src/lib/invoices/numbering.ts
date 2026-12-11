import "server-only";
import { and, eq, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { nextInvoiceNumber } from "@/lib/actions/invoice-number";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Assigns the next number of the yearly series. Locks the workspace's
 * invoices of that year so two invoices issued at once never get the same
 * number (the unique index is the final guarantee).
 */
export async function assignNumber(tx: Tx, workspaceId: string, date: string): Promise<string> {
  const year = Number(date.slice(0, 4));
  const suffix = `-${String(year % 100).padStart(2, "0")}`;
  const rows = await tx
    .select({ number: schema.invoices.number })
    .from(schema.invoices)
    .where(and(eq(schema.invoices.workspaceId, workspaceId), like(schema.invoices.number, `%${suffix}`)))
    .for("update");
  const [workspace] = await tx
    .select({ first: schema.workspaces.firstInvoiceNumber })
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, workspaceId));
  return nextInvoiceNumber(
    rows.map((r) => r.number),
    year,
    workspace.first,
  );
}
