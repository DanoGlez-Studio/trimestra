import { findDocumentRate } from "@trimestra/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { buildInvoiceHistory } from "@/components/invoice-detail/history";
import { InvoiceActions } from "@/components/invoice-detail/invoice-actions";
import { InvoiceHistory } from "@/components/invoice-detail/invoice-history";
import { InvoicePreview } from "@/components/invoice-detail/invoice-preview";
import { PaymentsPanel } from "@/components/invoice-detail/payments-panel";
import { PortalPanel } from "@/components/invoice-detail/portal-panel";
import { RepeatPanel } from "@/components/recurring-invoices/repeat-panel";
import { InvoiceStatusChip } from "@/components/ui/status-chip";
import { ListSkeleton } from "@/components/ui/states";
import { getBillingAccess } from "@/lib/billing/access";
import { getInvoice, getProfile, getToday } from "@/lib/data";
import { isDemo } from "@/lib/mode";
import { getCurrentWorkspace } from "@/lib/workspace";

interface InvoiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: InvoiceDetailPageProps) {
  const { id } = await params;
  const invoice = await getInvoice(id);
  return { title: invoice ? `Factura ${invoice.number}` : "Factura" };
}

/** Invoice detail: params are async in Next 16, so the body streams inside Suspense. */
export default function InvoiceDetailPage({ params }: InvoiceDetailPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Factura" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando factura" />
          </main>
        </>
      }
    >
      <InvoiceDetailContent params={params} />
    </Suspense>
  );
}

async function InvoiceDetailContent({ params }: InvoiceDetailPageProps) {
  const { id } = await params;
  const [invoice, profile, access, { role }] = await Promise.all([getInvoice(id), getProfile(), getBillingAccess(), getCurrentWorkspace()]);
  // People who can only look do not get the panels that change things.
  const canEdit = role !== "viewer";
  if (!invoice) notFound();

  const demo = isDemo();
  const today = getToday();
  const taxRate = findDocumentRate(invoice.taxRateId);
  const history = buildInvoiceHistory(invoice, today);
  const canRegisterPayment =
    invoice.displayStatus !== "draft" && invoice.displayStatus !== "void";

  return (
    <>
      <PageHeader
        title={`Factura ${invoice.number}`}
        subtitle={
          <span className="flex items-center gap-2">
            <span className="truncate">{invoice.client.name}</span>
            <InvoiceStatusChip status={invoice.displayStatus} />
          </span>
        }
        wideActions
        actions={
          <InvoiceActions
            key={invoice.id}
            demo={demo}
            invoiceId={invoice.id}
            displayStatus={invoice.displayStatus}
            today={today}
          />
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <Link href="/app/facturas" className="w-fit text-sm text-muted no-underline hover:text-ink">
          ← Facturas
        </Link>

        <div className="flex flex-wrap items-start gap-6">
          <div className="min-w-0 flex-[1_1_560px]">
            <InvoicePreview invoice={invoice} profile={profile} taxRate={taxRate} />
          </div>

          <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4">
            <PaymentsPanel
              key={invoice.id}
              invoice={invoice}
              demo={demo}
              today={today}
              canRegister={canRegisterPayment}
            />
            {canEdit && invoice.displayStatus !== "void" ? (
              <RepeatPanel
                invoiceId={invoice.id}
                invoiceDate={invoice.date}
                today={today}
                demo={demo}
                available={demo || access.hasPro}
              />
            ) : null}
            {canEdit && invoice.displayStatus !== "draft" ? (
              <PortalPanel clientId={invoice.clientId} demo={demo} available={demo || access.hasPro} />
            ) : null}
            <InvoiceHistory events={history} />
          </div>
        </div>
      </main>
    </>
  );
}
