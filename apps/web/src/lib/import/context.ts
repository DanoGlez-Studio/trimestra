import "server-only";
import { REGIONS } from "@trimestra/core";
import { getClients, getExpenses, getInvoices, getProfile, getQuotes, getToday } from "@/lib/data";
import { normalize } from "./cells";
import type { ImportContext } from "./drafts";
import { expenseId, type ExistingRecords } from "./review";

/** What the import screen needs from the workspace to recognise and review a file in the browser. */
export async function getImportContext(): Promise<{
  context: ImportContext;
  existing: ExistingRecords;
  clientNames: string[];
  taxRates: { id: string; label: string }[];
  defaultTaxRateId: string;
}> {
  const [profile, invoices, quotes, expenses, clients] = await Promise.all([
    getProfile(),
    getInvoices(),
    getQuotes(),
    getExpenses(),
    getClients(),
  ]);
  const { rates, defaultRateId } = REGIONS[profile.region];
  return {
    context: { name: profile.name, nif: profile.nif, region: profile.region, today: getToday() },
    existing: {
      invoiceNumbers: invoices.map((invoice) => invoice.number),
      quoteNumbers: quotes.map((quote) => quote.number),
      clients: clients.flatMap((client) => [normalize(client.name), normalize(client.nif)]).filter(Boolean),
      expenses: expenses.map(expenseId),
    },
    clientNames: clients.map((client) => client.name),
    taxRates: rates.map(({ id, label }) => ({ id, label })),
    defaultTaxRateId: defaultRateId,
  };
}
