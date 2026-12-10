import { formatDate, formatEUR, type TaxRate } from "@trimestra/core";
import type { InvoiceView, Profile } from "@/lib/data";

/** On-screen invoice document (PDF design is not available yet). */
export function InvoicePreview({
  invoice,
  profile,
  taxRate,
}: {
  invoice: InvoiceView;
  profile: Profile;
  taxRate: TaxRate;
}) {
  const { client, totals, lines } = invoice;

  return (
    <article className="flex flex-col gap-5 border border-border bg-surface p-10 text-[13px] leading-normal shadow-[0_10px_30px_rgba(11,18,32,0.08)] max-sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-12 w-[140px] items-center justify-center bg-surface-muted text-xs text-muted">
          Logo del titular
        </div>
        <div className="text-right">
          <div className="font-display text-[26px] font-bold">FACTURA</div>
          <div className="font-mono">
            {invoice.number} · {formatDate(invoice.date)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-muted">Emisor</div>
          <strong>{profile.name}</strong>
          <br />
          NIF {profile.nif}
          <br />
          {profile.address}
          <br />
          {profile.email} · {profile.phone}
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-muted">Cliente</div>
          <strong>{client.name}</strong>
          <br />
          NIF {client.nif}
          <br />
          {client.address}
          <br />
          {client.email}
        </div>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-ink text-left text-[11px] uppercase tracking-[0.04em]">
            <th className="py-1.5 font-semibold">Descripción</th>
            <th className="py-1.5 text-right font-semibold">Cant.</th>
            <th className="py-1.5 text-right font-semibold">Precio</th>
            <th className="py-1.5 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={`${line.description}-${index}`} className="border-b border-border">
              <td className="py-2">{line.description}</td>
              <td className="py-2 text-right">{line.quantity}</td>
              <td className="py-2 text-right">{formatEUR(line.unitPrice)}</td>
              <td className="py-2 text-right">{formatEUR(totals.lineTotals[index] ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ml-auto flex w-1/2 min-w-[200px] flex-col gap-1 max-sm:w-full">
        <div className="flex justify-between">
          <span>Base imponible</span>
          <span>{formatEUR(totals.base)}</span>
        </div>
        <div className="flex justify-between">
          <span>{taxRate.label}</span>
          <span>{formatEUR(totals.tax)}</span>
        </div>
        {invoice.irpfPercent > 0 && (
          <div className="flex justify-between">
            <span>IRPF {formatPercent(invoice.irpfPercent)} %</span>
            <span>−{formatEUR(totals.irpf)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-ink pt-1.5 text-base font-bold">
          <span>TOTAL</span>
          <span>{formatEUR(totals.total)}</span>
        </div>
      </div>

      {invoice.exemptionNote && <p className="text-muted">{invoice.exemptionNote}</p>}

      <div className="text-muted">
        Forma de pago: {invoice.paymentMethod.toLowerCase()}
        {invoice.dueDate ? ` · Vencimiento ${formatDate(invoice.dueDate)}` : ""}
      </div>
    </article>
  );
}

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}
