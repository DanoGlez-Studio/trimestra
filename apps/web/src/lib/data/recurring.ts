import "server-only";
import { computeInvoiceTotals, findDocumentRate, type InvoiceLine } from "@trimestra/core";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Frequency } from "@/lib/jobs/schedule";
import { getCurrentWorkspace } from "@/lib/workspace";
import { getClients } from "./index";

export interface RecurringInvoiceView {
  id: string;
  clientName: string;
  description: string;
  total: number;
  frequency: Frequency;
  nextDate: string;
  endDate: string | null;
  mode: "draft" | "issue" | "send";
  active: boolean;
  lastInvoiceId: string | null;
  lastError: string | null;
}

export async function getRecurringInvoices(): Promise<RecurringInvoiceView[]> {
  const { workspaceId } = await getCurrentWorkspace();
  const [rows, clients] = await Promise.all([
    db
      .select()
      .from(schema.recurringInvoices)
      .where(eq(schema.recurringInvoices.workspaceId, workspaceId))
      .orderBy(desc(schema.recurringInvoices.active), schema.recurringInvoices.nextDate),
    getClients(),
  ]);
  return rows.map((row) => {
    const lines = row.lines as InvoiceLine[];
    return {
      id: row.id,
      clientName: clients.find((client) => client.id === row.clientId)?.name ?? "",
      description: lines[0]?.description ?? "",
      total: computeInvoiceTotals({ lines, taxPercent: findDocumentRate(row.taxRateId).percent, irpfPercent: row.irpfPercent }).total,
      frequency: row.frequency,
      nextDate: row.nextDate,
      endDate: row.endDate,
      mode: row.mode,
      active: row.active,
      lastInvoiceId: row.lastInvoiceId,
      lastError: row.lastError,
    };
  });
}

export async function getReminderSettings(): Promise<{ enabled: boolean; before: number; after: number }> {
  const { workspaceId } = await getCurrentWorkspace();
  const [row] = await db
    .select({ since: schema.workspaces.remindersSince, before: schema.workspaces.reminderDaysBefore, after: schema.workspaces.reminderDaysAfter })
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, workspaceId));
  return { enabled: row.since !== null, before: row.before, after: row.after };
}
