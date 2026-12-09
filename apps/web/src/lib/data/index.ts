/**
 * Data access for the app. Screens call these functions only, never the demo
 * dataset directly, so they keep working when a database replaces it.
 */
import {
  computeInvoiceTotals,
  deriveInvoiceStatus,
  findRate,
  type InvoiceStatus,
  type InvoiceTotals,
} from "@trimestra/core";
import { DEMO_TODAY, demoClients, demoExpenses, demoInvoices, demoProfile, demoQuotes } from "./demo";
import type { Client, Expense, Invoice, Profile, Quote } from "./types";

export type * from "./types";

/** Today's date (ISO). The demo is frozen on a fixed day so its story stays coherent. */
export function getToday(): string {
  return DEMO_TODAY;
}

export async function getProfile(): Promise<Profile> {
  return demoProfile;
}

export async function getClients(): Promise<Client[]> {
  return demoClients;
}

export async function getClient(id: string): Promise<Client | undefined> {
  return demoClients.find((c) => c.id === id);
}

export interface InvoiceView extends Invoice {
  client: Client;
  totals: InvoiceTotals;
  paid: number;
  due: number;
  displayStatus: InvoiceStatus;
  exemptionNote?: string;
}

function toView(invoice: Invoice, profile: Profile): InvoiceView {
  const rate = findRate(profile.region, invoice.taxRateId);
  const totals = computeInvoiceTotals({ lines: invoice.lines, taxPercent: rate.percent, irpfPercent: invoice.irpfPercent });
  const paid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
  return {
    ...invoice,
    client: demoClients.find((c) => c.id === invoice.clientId)!,
    totals,
    paid,
    due: Math.max(0, totals.total - paid),
    exemptionNote: rate.exemptionNote,
    displayStatus: deriveInvoiceStatus({
      status: invoice.status,
      total: totals.total,
      payments: invoice.payments.map((p) => p.amount),
      dueDate: invoice.dueDate,
      today: getToday(),
    }),
  };
}

/** Invoices with client, totals and derived status, newest first. */
export async function getInvoices(): Promise<InvoiceView[]> {
  const profile = await getProfile();
  return demoInvoices.map((i) => toView(i, profile)).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getInvoice(id: string): Promise<InvoiceView | undefined> {
  return (await getInvoices()).find((i) => i.id === id);
}

export async function getQuotes(): Promise<Quote[]> {
  return demoQuotes;
}

export async function getExpenses(): Promise<Expense[]> {
  return [...demoExpenses].sort((a, b) => b.date.localeCompare(a.date));
}
