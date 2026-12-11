import { findDocumentRate } from "@trimestra/core";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvoiceDocument } from "@/components/portal/invoice-document";
import { PayPanel } from "@/components/portal/pay-panel";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PortalHeader } from "@/components/portal/portal-header";
import { portalLink } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { requirePortal } from "@/lib/portal/page";

export const metadata = { title: "Factura" };

interface PortalInvoicePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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
  const { viewer, data, query } = await requirePortal(resolvedParams);
  const invoice = data.invoices.find((item) => item.id === id);
  if (!invoice) notFound();

  return (
    <>
      <PortalHeader brandName={data.profile.name} logo={data.logo} backHref={portalLink("/portal/documentos", query)} />
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-wrap items-start gap-6 px-6 py-7 max-sm:px-4">
        <div className="min-w-0 flex-[1_1_520px]">
          <InvoiceDocument
            invoice={invoice}
            profile={data.profile}
            taxRate={findDocumentRate(invoice.taxRateId)}
            pdfHref={portalLink(`/portal/facturas/${invoice.id}/pdf`, query, "download=1")}
          />
        </div>
        <aside className="min-w-0 flex-[0_1_380px]" aria-label="Cómo pagar">
          <PayPanel
            due={invoice.displayStatus === "void" ? 0 : invoice.due}
            voided={invoice.displayStatus === "void"}
            invoiceNumber={invoice.number}
            paymentMethod={invoice.paymentMethod}
            contact={data.profile.email}
            demo={viewer.demo}
          />
        </aside>
      </main>
      <PortalFooter profile={data.profile} />
    </>
  );
}
