import { addDays } from "@trimestra/core";
import { PageHeader } from "@/components/app/page-header";
import { QuoteForm } from "@/components/quotes/quote-form";
import { getClients, getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Nuevo presupuesto" };

/** Server page: loads profile and clients for the new-quote form. */
export default async function NewQuotePage() {
  const [profile, clients] = await Promise.all([getProfile(), getClients()]);
  const today = getToday();
  const validUntil = addDays(today, 30);
  const demo = isDemo();

  return (
    <>
      <PageHeader title="Nuevo presupuesto" subtitle="Se convierte en factura cuando el cliente lo acepte" />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <QuoteForm
          profile={profile}
          clients={clients}
          initialDate={today}
          initialValidUntil={validUntil}
          demo={demo}
        />
      </main>
    </>
  );
}
