import { computeInvoiceTotals, findRate } from "@trimestra/core";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AttentionCards } from "@/components/portal/attention-cards";
import { DocumentList, type PortalReceipt } from "@/components/portal/document-list";
import { DocumentTabs, parsePortalTab } from "@/components/portal/document-tabs";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PortalHeader } from "@/components/portal/portal-header";
import { resolveClientId, shortClientName } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { getClient, getInvoices, getProfile, getQuotes } from "@/lib/data";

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
  const clientId = resolveClientId(params.cliente);
  const tab = parsePortalTab(params.tab);

  const [client, invoices, quotes, profile] = await Promise.all([
    getClient(clientId),
    getInvoices(),
    getQuotes(),
    getProfile(),
  ]);
  if (!client) notFound();

  const clientInvoices = invoices
    .filter((invoice) => invoice.clientId === clientId && invoice.displayStatus !== "draft")
    .sort((a, b) => b.date.localeCompare(a.date));

  const clientQuotes = quotes
    .filter((quote) => quote.clientId === clientId && quote.status !== "draft")
    .map((quote) => {
      const rate = findRate(profile.region, quote.taxRateId);
      const totals = computeInvoiceTotals({
        lines: quote.lines,
        taxPercent: rate.percent,
        irpfPercent: quote.irpfPercent,
      });
      return { ...quote, totals };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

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
      <PortalHeader brandName={profile.name} clientName={client.name} />
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-[22px] px-6 py-8 max-sm:px-4">
        <h1 className="font-display text-[30px] font-bold max-sm:text-[26px]">
          Hola, {shortClientName(client.name)}
        </h1>

        <AttentionCards clientId={clientId} unpaid={unpaid} pendingQuote={pendingQuote} />

        <DocumentTabs
          tab={tab}
          clientId={clientId}
          counts={{
            facturas: clientInvoices.length,
            presupuestos: clientQuotes.length,
            recibos: receipts.length,
          }}
        />

        <DocumentList
          tab={tab}
          clientId={clientId}
          invoices={clientInvoices}
          quotes={clientQuotes}
          receipts={receipts}
        />

        <PortalFooter profile={profile} />
      </main>
    </>
  );
}
