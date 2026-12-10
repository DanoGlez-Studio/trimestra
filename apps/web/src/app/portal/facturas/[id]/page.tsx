import { findRate, formatEUR } from "@trimestra/core";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvoiceDocument } from "@/components/portal/invoice-document";
import { PayPanel } from "@/components/portal/pay-panel";
import { PortalHeader } from "@/components/portal/portal-header";
import { clientQuery, resolveClientId } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { getInvoice, getProfile } from "@/lib/data";
import { isDemo } from "@/lib/mode";

interface PortalInvoicePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PortalInvoicePageProps) {
  const { id } = await params;
  const invoice = await getInvoice(id);
  return { title: invoice ? `Factura ${invoice.number}` : "Factura" };
}

export default function PortalInvoicePage({ params, searchParams }: PortalInvoicePageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PortalHeader />
          <main className="mx-auto w-full max-w-[1040px] px-6 py-7 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando factura" />
          </main>
        </>
      }
    >
      <PortalInvoiceContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PortalInvoiceContent({ params, searchParams }: PortalInvoicePageProps) {
  const [{ id }, resolvedParams] = await Promise.all([params, searchParams]);
  const clientId = resolveClientId(resolvedParams.cliente);
  const demo = isDemo();

  const [invoice, profile] = await Promise.all([getInvoice(id), getProfile()]);
  if (!invoice || invoice.clientId !== clientId || invoice.displayStatus === "draft") {
    notFound();
  }

  const taxRate = findRate(profile.region, invoice.taxRateId);

  return (
    <>
      <PortalHeader
        brandName={profile.name}
        backHref={`/portal/documentos?${clientQuery(clientId)}`}
      />
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-wrap items-start gap-6 px-6 py-7 max-sm:px-4">
        <div className="min-w-0 flex-[1_1_520px]">
          <InvoiceDocument invoice={invoice} profile={profile} taxRate={taxRate} />
        </div>
        <aside className="min-w-0 flex-[0_1_380px]" aria-label={`Pagar ${formatEUR(invoice.due)}`}>
          <PayPanel due={invoice.due} invoiceNumber={invoice.number} demo={demo} />
        </aside>
      </main>
    </>
  );
}
