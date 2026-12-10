import { addDays, formatInvoiceNumber } from "@trimestra/core";
import { PageHeader } from "@/components/app/page-header";
import { InvoiceForm } from "@/components/invoice-editor/invoice-form";
import { getClients, getInvoices, getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Nueva factura" };

/** Server page: loads profile, clients and the next invoice number for the year. */
export default async function NewInvoicePage() {
  const [profile, clients, invoices] = await Promise.all([
    getProfile(),
    getClients(),
    getInvoices(),
  ]);
  const today = getToday();
  const year = Number(today.slice(0, 4));
  const yearCount = invoices.filter((invoice) => invoice.date.startsWith(String(year))).length;
  const nextNumber = formatInvoiceNumber(yearCount + 1, year);
  const dueDate = addDays(today, 30);
  const demo = isDemo();

  return (
    <>
      <PageHeader
        title="Nueva factura"
        subtitle={<span className="font-mono">{nextNumber}</span>}
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <InvoiceForm
          profile={profile}
          clients={clients}
          initialNumber={nextNumber}
          initialDate={today}
          initialDueDate={dueDate}
          demo={demo}
        />
      </main>
    </>
  );
}
