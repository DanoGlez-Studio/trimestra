import { findDocumentRate } from "@trimestra/core";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PortalHeader } from "@/components/portal/portal-header";
import { QuoteDocument } from "@/components/portal/quote-document";
import { portalLink } from "@/components/portal/theme";
import { ListSkeleton } from "@/components/ui/states";
import { getToday } from "@/lib/data";
import { requirePortal } from "@/lib/portal/page";

export const metadata = { title: "Presupuesto" };

interface PortalQuotePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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
  const { viewer, data, query } = await requirePortal(resolvedParams);
  const quote = data.quotes.find((item) => item.id === id);
  if (!quote) notFound();

  return (
    <>
      <PortalHeader brandName={data.profile.name} logo={data.logo} backHref={portalLink("/portal/documentos", query)} />
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-[18px] px-6 py-8 max-sm:px-4">
        <QuoteDocument
          quote={quote}
          taxRate={findDocumentRate(quote.taxRateId)}
          demo={viewer.demo}
          expired={quote.validUntil < getToday()}
          pdfHref={portalLink(`/portal/presupuestos/${quote.id}/pdf`, query, "download=1")}
        />
        <PortalFooter profile={data.profile} />
      </main>
    </>
  );
}
