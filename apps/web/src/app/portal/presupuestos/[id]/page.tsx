import { computeInvoiceTotals, findRate } from "@trimestra/core";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PortalHeader } from "@/components/portal/portal-header";
import { QuoteDocument } from "@/components/portal/quote-document";
import { clientQuery, resolveClientId } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { getQuotes, getProfile } from "@/lib/data";
import { isDemo } from "@/lib/mode";

interface PortalQuotePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PortalQuotePageProps) {
  const { id } = await params;
  const quotes = await getQuotes();
  const quote = quotes.find((item) => item.id === id);
  return { title: quote ? `Presupuesto ${quote.number}` : "Presupuesto" };
}

export default function PortalQuotePage({ params, searchParams }: PortalQuotePageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PortalHeader />
          <main className="mx-auto w-full max-w-[760px] px-6 py-8 max-sm:px-4">
            <ListSkeleton rows={5} label="Cargando presupuesto" />
          </main>
        </>
      }
    >
      <PortalQuoteContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PortalQuoteContent({ params, searchParams }: PortalQuotePageProps) {
  const [{ id }, resolvedParams] = await Promise.all([params, searchParams]);
  const clientId = resolveClientId(resolvedParams.cliente);
  const demo = isDemo();

  const [quotes, profile] = await Promise.all([getQuotes(), getProfile()]);
  const quote = quotes.find((item) => item.id === id);
  if (!quote || quote.clientId !== clientId || quote.status === "draft") {
    notFound();
  }

  const taxRate = findRate(profile.region, quote.taxRateId);
  const totals = computeInvoiceTotals({
    lines: quote.lines,
    taxPercent: taxRate.percent,
    irpfPercent: quote.irpfPercent,
  });

  return (
    <>
      <PortalHeader
        brandName={profile.name}
        backHref={`/portal/documentos?${clientQuery(clientId)}`}
      />
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-[18px] px-6 py-8 max-sm:px-4">
        <QuoteDocument quote={{ ...quote, totals }} taxRate={taxRate} demo={demo} />
        <PortalFooter />
      </main>
    </>
  );
}
