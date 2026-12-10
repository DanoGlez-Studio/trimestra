import { formatInvoiceNumber } from "@trimestra/core";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { InvoiceForm } from "@/components/invoice-editor/invoice-form";
import { ListSkeleton } from "@/components/ui/states";
import { getClients, getInvoice, getInvoices, getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";

interface EditInvoicePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EditInvoicePageProps) {
  const { id } = await params;
  const invoice = await getInvoice(id);
  return { title: invoice ? `Editar ${invoice.number}` : "Editar factura" };
}

/** Edit draft: params are async in Next 16, so the body streams inside Suspense. */
export default function EditInvoicePage({ params }: EditInvoicePageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Editar factura" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando factura" />
          </main>
        </>
      }
    >
      <EditInvoiceContent params={params} />
    </Suspense>
  );
}

async function EditInvoiceContent({ params }: EditInvoicePageProps) {
  const { id } = await params;
  const [invoice, profile, clients, invoices] = await Promise.all([
    getInvoice(id),
    getProfile(),
    getClients(),
    getInvoices(),
  ]);
  if (!invoice) notFound();
  if (invoice.displayStatus !== "draft") {
    redirect(`/app/facturas/${id}`);
  }

  const today = getToday();
  const year = Number(today.slice(0, 4));
  const yearCount = invoices.filter((row) => row.date.startsWith(String(year))).length;
  const previewNumber = formatInvoiceNumber(yearCount + 1, year);
  const demo = isDemo();

  return (
    <>
      <PageHeader
        title="Editar borrador"
        subtitle={
          <span className="font-mono">
            {previewNumber} <span className="font-sans text-muted">· se asigna al emitir</span>
          </span>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <InvoiceForm
          profile={profile}
          clients={clients}
          previewNumber={previewNumber}
          invoiceId={invoice.id}
          defaults={{
            clientId: invoice.clientId,
            date: invoice.date,
            dueDate: invoice.dueDate ?? "",
            lines: invoice.lines,
            taxRateId: invoice.taxRateId,
            irpfPercent: invoice.irpfPercent,
            paymentMethod: invoice.paymentMethod,
            notes: invoice.notes,
          }}
          demo={demo}
        />
      </main>
    </>
  );
}
