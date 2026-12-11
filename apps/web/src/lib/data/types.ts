import type { Cents, InvoiceLine, InvoiceStatus, QuoteStatus, TaxRegion } from "@trimestra/core";

export interface Profile {
  name: string;
  initials: string;
  nif: string;
  address: string;
  email: string;
  phone: string;
  region: TaxRegion;
}

export interface Client {
  id: string;
  name: string;
  kind: "company" | "individual";
  nif: string;
  email: string;
  address: string;
}

export interface Payment {
  id: string;
  date: string;
  amount: Cents;
  method: string;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  date: string;
  dueDate: string | null;
  /** Stored status; the displayed one comes from `deriveInvoiceStatus`. */
  status: InvoiceStatus;
  lines: InvoiceLine[];
  taxRateId: string;
  irpfPercent: number;
  paymentMethod: string;
  notes?: string;
  payments: Payment[];
}

export interface Quote {
  id: string;
  number: string;
  clientId: string;
  date: string;
  validUntil: string;
  status: QuoteStatus;
  /** Set when the quote was turned into an invoice (it can only happen once). */
  convertedInvoiceId?: string;
  /** When the client accepted or rejected it in the portal, and their comment. */
  response?: { at: string; by: string; comment: string };
  lines: InvoiceLine[];
  taxRateId: string;
  irpfPercent: number;
}

export interface Expense {
  id: string;
  date: string;
  supplier: string;
  category: string;
  base: Cents;
  tax: Cents;
  deductible: boolean;
  /** Missing invoice for a recurring expense. */
  missingReceipt?: boolean;
  recurring?: "monthly" | "yearly";
}
