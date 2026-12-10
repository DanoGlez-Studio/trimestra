import { formatDate, formatEUR, type InvoiceLine, type InvoiceTotals } from "@trimestra/core";
import type { Client, Profile } from "@/lib/data";
import { isValidIsoDate } from "./validation";

export interface InvoicePreviewProps {
  profile: Profile;
  client: Client | undefined;
  number: string;
  date: string;
  dueDate: string;
  lines: readonly InvoiceLine[];
  totals: InvoiceTotals;
  taxLabel: string;
  irpfPercent: number;
  exemptionNote: string;
  paymentMethod: string;
  notes: string;
}

/** Live A4-proportioned invoice preview synced with the editor state. */
export function InvoicePreview({
  profile,
  client,
  number,
  date,
  dueDate,
  lines,
  totals,
  taxLabel,
  irpfPercent,
  exemptionNote,
  paymentMethod,
  notes,
}: InvoicePreviewProps) {
  const formattedDate = isValidIsoDate(date) ? formatDate(date) : "—";
  const formattedDueDate = isValidIsoDate(dueDate) ? formatDate(dueDate) : null;
  const trimmedNote = exemptionNote.trim();
  const trimmedNotes = notes.trim();

  return (
    <aside aria-label="Vista previa de la factura" className="flex flex-col gap-3 lg:sticky lg:top-6">
      <div className="flex items-center justify-between text-[13px] text-muted">
        <span>Vista previa · A4</span>
        <span>Actualizada en tiempo real</span>
      </div>

      <div className="flex min-h-[460px] flex-col gap-4 rounded border border-border bg-surface p-6 text-xs leading-relaxed text-ink shadow-[0_10px_30px_rgba(11,18,32,0.12)] sm:aspect-[210/297] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-9 items-center justify-center rounded bg-surface-muted px-3 font-display text-xs font-bold tracking-wider text-muted">
            {profile.initials}
          </div>
          <div className="text-right">
            <div className="font-display text-lg font-bold tracking-wide text-ink">FACTURA</div>
            <div className="font-mono text-[11px] text-muted">
              {number.trim() || "Sin número"} · {formattedDate}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Emisor</span>
            <strong className="text-ink">{profile.name}</strong>
            <span className="text-muted">NIF {profile.nif}</span>
            <span className="text-muted">{profile.address}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Cliente</span>
            {client ? (
              <>
                <strong className="text-ink">{client.name}</strong>
                <span className="text-muted">NIF {client.nif}</span>
                <span className="text-muted">{client.address}</span>
              </>
            ) : (
              <span className="italic text-muted">Selecciona un cliente</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-ink/80 pt-3">
          <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-muted">
            <span>Concepto</span>
            <span>Importe</span>
          </div>
          {lines.length === 0 ? (
            <p className="py-2 italic text-muted">Sin conceptos añadidos.</p>
          ) : (
            lines.map((line, index) => (
              <div key={index} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-words text-ink">
                  {line.description || <span className="italic text-muted">Sin descripción</span>}
                  <span className="ml-1.5 text-muted">
                    × {line.quantity} ({formatEUR(line.unitPrice)})
                  </span>
                </span>
                <span className="shrink-0 font-medium text-ink">
                  {formatEUR(totals.lineTotals[index] ?? 0)}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="ml-auto flex w-full max-w-[240px] flex-col gap-1 border-t border-border pt-3">
          <div className="flex justify-between gap-2 text-muted">
            <span>Base imponible</span>
            <span className="text-ink">{formatEUR(totals.base)}</span>
          </div>
          <div className="flex justify-between gap-2 text-muted">
            <span>{taxLabel}</span>
            <span className="text-ink">{formatEUR(totals.tax)}</span>
          </div>
          {irpfPercent > 0 && (
            <div className="flex justify-between gap-2 text-muted">
              <span>Retención IRPF ({irpfPercent} %)</span>
              <span className="text-ink">{formatEUR(-totals.irpf)}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between gap-2 border-t border-ink/80 pt-1.5 text-sm font-bold text-ink">
            <span>TOTAL</span>
            <span>{formatEUR(totals.total)}</span>
          </div>
        </div>

        {trimmedNote && <p className="italic text-muted">{trimmedNote}</p>}

        {trimmedNotes && (
          <div className="rounded bg-surface-muted px-3 py-2 text-[11px] text-muted">
            <span className="font-semibold text-ink">Notas: </span>
            <span className="whitespace-pre-line">{trimmedNotes}</span>
          </div>
        )}

        <div className="mt-auto border-t border-border pt-3 text-[11px] text-muted">
          Forma de pago: {paymentMethod}
          {formattedDueDate ? ` · Vencimiento ${formattedDueDate}` : ""}
        </div>
      </div>

      <div className="flex items-baseline justify-between rounded bg-chrome px-4 py-3.5 text-chrome-ink">
        <span className="text-sm text-chrome-soft">Total a cobrar</span>
        <span className="font-display text-2xl font-bold">{formatEUR(totals.total)}</span>
      </div>
    </aside>
  );
}
