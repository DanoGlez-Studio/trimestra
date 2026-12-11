/**
 * Data access for the app. Screens call these functions only, never the
 * database directly. Every query is scoped to the current workspace
 * (`getCurrentWorkspace`), so a request can never read another workspace.
 */
import "server-only";
import {
  computeInvoiceTotals,
  deriveInvoiceStatus,
  findDocumentRate,
  type InvoiceStatus,
  type InvoiceTotals,
} from "@trimestra/core";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import { getCurrentWorkspace } from "@/lib/workspace";
import { DEMO_TODAY } from "./demo";
import type { Client, Expense, Invoice, Profile, Quote } from "./types";

export type * from "./types";

/**
 * Today's date (ISO, Spanish time). The demo is frozen on a fixed day so its
 * story (overdue invoices, upcoming deadlines) stays coherent.
 */
export function getToday(): string {
  if (process.env.TRIMESTRA_MODE === "demo" || !process.env.TRIMESTRA_MODE) return DEMO_TODAY;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "T";
}

export const getProfile = cache(async (): Promise<Profile> => profileOf((await getCurrentWorkspace()).workspaceId));

/*
 * The loaders below take the workspace explicitly. Screens use the cached
 * functions of the current workspace; the client portal passes the workspace
 * of its signed-in client (`lib/portal`).
 */

export async function profileOf(workspaceId: string): Promise<Profile> {
  const [w] = await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).limit(1);
  return {
    name: w.name,
    initials: initialsOf(w.name),
    nif: w.nif,
    address: w.address,
    email: w.email,
    phone: w.phone,
    region: w.region,
  };
}

export const getClients = cache(async (): Promise<Client[]> => clientsOf((await getCurrentWorkspace()).workspaceId));

export async function clientsOf(workspaceId: string): Promise<Client[]> {
  const rows = await db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.workspaceId, workspaceId))
    .orderBy(asc(schema.clients.name));
  return rows.map(({ id, name, kind, nif, email, address }) => ({ id, name, kind, nif, email, address }));
}

export async function getClient(id: string): Promise<Client | undefined> {
  return (await getClients()).find((c) => c.id === id);
}

export interface InvoiceView extends Invoice {
  client: Client;
  totals: InvoiceTotals;
  paid: number;
  due: number;
  displayStatus: InvoiceStatus;
  exemptionNote?: string;
}

async function rawInvoicesOf(workspaceId: string, clientId?: string): Promise<Invoice[]> {
  const rows = await db
    .select()
    .from(schema.invoices)
    .where(
      and(eq(schema.invoices.workspaceId, workspaceId), clientId ? eq(schema.invoices.clientId, clientId) : undefined),
    )
    .orderBy(desc(schema.invoices.date));
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const [lines, pays] = await Promise.all([
    db
      .select()
      .from(schema.invoiceLines)
      .where(inArray(schema.invoiceLines.invoiceId, ids))
      .orderBy(asc(schema.invoiceLines.position)),
    db.select().from(schema.payments).where(inArray(schema.payments.invoiceId, ids)).orderBy(asc(schema.payments.date)),
  ]);

  return rows.map((r) => ({
    id: r.id,
    number: r.number ?? "Borrador",
    clientId: r.clientId,
    date: r.date,
    dueDate: r.dueDate,
    status: r.status,
    taxRateId: r.taxRateId,
    irpfPercent: r.irpfPercent,
    paymentMethod: r.paymentMethod,
    notes: r.notes ?? undefined,
    lines: lines
      .filter((l) => l.invoiceId === r.id)
      .map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice })),
    payments: pays
      .filter((p) => p.invoiceId === r.id)
      .map(({ id, date, amount, method }) => ({ id, date, amount, method })),
  }));
}

/** Invoices with client, totals and derived status, newest first. */
export const getInvoices = cache(async (): Promise<InvoiceView[]> => {
  const { workspaceId } = await getCurrentWorkspace();
  return withTotals(await rawInvoicesOf(workspaceId), await getClients());
});

/** Invoices of any workspace: for background jobs, which have no signed-in person. */
export async function invoicesOf(workspaceId: string): Promise<InvoiceView[]> {
  const [invoices, clients] = await Promise.all([rawInvoicesOf(workspaceId), clientsOf(workspaceId)]);
  return withTotals(invoices, clients);
}

/** The invoices of one client of a workspace, without drafts: what the client may see. */
export async function clientInvoicesOf(workspaceId: string, client: Client): Promise<InvoiceView[]> {
  const invoices = await rawInvoicesOf(workspaceId, client.id);
  return withTotals(
    invoices.filter((invoice) => invoice.status !== "draft"),
    [client],
  );
}

function withTotals(invoices: Invoice[], clients: Client[]): InvoiceView[] {
  const today = getToday();
  return invoices.map((invoice) => {
    const rate = findDocumentRate(invoice.taxRateId);
    const totals = computeInvoiceTotals({
      lines: invoice.lines,
      taxPercent: rate.percent,
      irpfPercent: invoice.irpfPercent,
    });
    const paid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
    return {
      ...invoice,
      client: clients.find((c) => c.id === invoice.clientId)!,
      totals,
      paid,
      due: Math.max(0, totals.total - paid),
      exemptionNote: rate.exemptionNote,
      displayStatus: deriveInvoiceStatus({
        status: invoice.status,
        total: totals.total,
        payments: invoice.payments.map((p) => p.amount),
        dueDate: invoice.dueDate,
        today,
      }),
    };
  });
}

export async function getInvoice(id: string): Promise<InvoiceView | undefined> {
  return (await getInvoices()).find((i) => i.id === id);
}

export const getQuotes = cache(async (): Promise<Quote[]> => quotesOf((await getCurrentWorkspace()).workspaceId));

export async function quotesOf(workspaceId: string, clientId?: string): Promise<Quote[]> {
  const rows = await db
    .select()
    .from(schema.quotes)
    .where(and(eq(schema.quotes.workspaceId, workspaceId), clientId ? eq(schema.quotes.clientId, clientId) : undefined))
    .orderBy(desc(schema.quotes.date));
  if (rows.length === 0) return [];
  const lines = await db
    .select()
    .from(schema.quoteLines)
    .where(
      inArray(
        schema.quoteLines.quoteId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(schema.quoteLines.position));
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    clientId: r.clientId,
    date: r.date,
    validUntil: r.validUntil,
    status: r.status,
    convertedInvoiceId: r.convertedInvoiceId ?? undefined,
    response: r.respondedAt
      ? { at: r.respondedAt.toISOString(), by: r.respondedBy ?? "", comment: r.clientComment ?? "" }
      : undefined,
    taxRateId: r.taxRateId,
    irpfPercent: r.irpfPercent,
    lines: lines
      .filter((l) => l.quoteId === r.id)
      .map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice })),
  }));
}

export const getExpenses = cache(async (): Promise<Expense[]> => {
  const { workspaceId } = await getCurrentWorkspace();
  const rows = await db
    .select()
    .from(schema.expenses)
    .where(and(eq(schema.expenses.workspaceId, workspaceId)))
    .orderBy(desc(schema.expenses.date));
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    supplier: r.supplier,
    category: r.category,
    base: r.base,
    tax: r.tax,
    deductible: r.deductible,
    missingReceipt: r.missingReceipt || undefined,
    recurring: r.recurring ?? undefined,
  }));
});
