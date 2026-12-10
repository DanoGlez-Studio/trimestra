import { formatEUR } from "@trimestra/core";
import type { InvoiceView } from "@/lib/data";

export type HistoryTone = "muted" | "ink" | "brand" | "info" | "danger";

export interface HistoryEvent {
  id: string;
  label: string;
  date: string;
  tone: HistoryTone;
}

/** Builds a simple timeline from invoice fields and payments (newest first). */
export function buildInvoiceHistory(invoice: InvoiceView, today: string): HistoryEvent[] {
  const events: HistoryEvent[] = [];

  events.push({
    id: "created",
    label: "Creada",
    date: invoice.date,
    tone: "muted",
  });

  if (invoice.status !== "draft") {
    events.push({
      id: "issued",
      label: "Emitida",
      date: invoice.date,
      tone: "ink",
    });
  }

  const sortedPayments = [...invoice.payments].sort((a, b) => a.date.localeCompare(b.date));
  sortedPayments.forEach((payment, index) => {
    events.push({
      id: payment.id,
      label: `Recibo ${index + 1} registrado · ${formatEUR(payment.amount)}`,
      date: payment.date,
      tone: "brand",
    });
  });

  const isOverdue =
    invoice.displayStatus === "overdue" ||
    (invoice.due > 0 && invoice.dueDate !== null && invoice.dueDate < today && invoice.status !== "draft" && invoice.status !== "void");

  if (isOverdue && invoice.dueDate) {
    events.push({
      id: "overdue",
      label: "Vencida",
      date: invoice.dueDate,
      tone: "danger",
    });
  }

  return events.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.id.localeCompare(a.id);
  });
}
