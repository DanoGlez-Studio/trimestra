import { Suspense } from "react";
import { AttentionCards } from "@/components/portal/attention-cards";
import { DocumentList, type PortalReceipt } from "@/components/portal/document-list";
import { DocumentTabs, parsePortalTab } from "@/components/portal/document-tabs";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PortalHeader } from "@/components/portal/portal-header";
import { shortClientName } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { requirePortal } from "@/lib/portal/page";

export const metadata = { title: "Mis documentos" };

interface DocumentosPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function PortalDocumentosPage({ searchParams }: DocumentosPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PortalHeader />
          <main className="mx-auto w-full max-w-[1040px] px-6 py-8 max-sm:px-4">
            <ListSkeleton rows={5} label="Cargando documentos" />
          </main>
        </>
      }
    >
      <DocumentosContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DocumentosContent({ searchParams }: DocumentosPageProps) {
  const params = await searchParams;
  const { data, query } = await requirePortal(params);
  const { client, invoices: clientInvoices, quotes: clientQuotes, profile } = data;
  const tab = parsePortalTab(params.tab);

  const receipts: PortalReceipt[] = clientInvoices
    .flatMap((invoice) =>
      invoice.payments.map((payment) => ({
        id: payment.id,
        invoiceId: invoice.id,
        invoiceNumber: invoice.number,
        date: payment.date,
        amount: payment.amount,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const unpaid = clientInvoices.find((invoice) => invoice.due > 0 && invoice.displayStatus !== "void");
  const pendingQuote = clientQuotes.find((quote) => quote.status === "sent");

  return (
    <>
      <PortalHeader brandName={profile.name} logo={data.logo} clientName={client.name} />
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-[22px] px-6 py-8 max-sm:px-4">
        <h1 className="font-display text-[30px] font-bold max-sm:text-[26px]">
          Hola, {shortClientName(client.name)}
        </h1>
        <p className="-mt-3 text-sm text-muted">Tus facturas y presupuestos de {profile.name}.</p>

        <AttentionCards query={query} unpaid={unpaid} pendingQuote={pendingQuote} />

        <DocumentTabs
          tab={tab}
          query={query}
          counts={{
            facturas: clientInvoices.length,
            presupuestos: clientQuotes.length,
            recibos: receipts.length,
          }}
        />

        <DocumentList
          tab={tab}
          query={query}
          invoices={clientInvoices}
          quotes={clientQuotes}
          receipts={receipts}
        />

        <PortalFooter profile={profile} />
      </main>
    </>
  );
}
