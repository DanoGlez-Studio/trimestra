import "server-only";
import { getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";
import { deleteOrphanReceipts } from "@/lib/receipts/store";
import { runRecurringInvoices } from "./recurring";
import { sendReminders } from "./reminders";

const FIRST_RUN_MS = 2 * 60_000;
const EVERY_MS = 15 * 60_000;

/** Recurring invoices and reminders, every 15 minutes while the server is up. Never in the demo. */
export function startJobs(): void {
  if (isDemo()) return;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const today = getToday();
      await runRecurringInvoices(today);
      await deleteOrphanReceipts();
      // Reminders wait until 9:00 in Spain, so clients do not get them at night.
      const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
      if (hour >= 9) await sendReminders(today);
    } catch (error) {
      console.error("[jobs]", error);
    } finally {
      running = false;
    }
  };
  setTimeout(run, FIRST_RUN_MS).unref();
  setInterval(run, EVERY_MS).unref();
}
