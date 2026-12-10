import { formatDate } from "@trimestra/core";
import { Card } from "@/components/ui/card";
import { type HistoryEvent, type HistoryTone } from "./history";

const TONE_CLASS: Record<HistoryTone, string> = {
  muted: "bg-border-strong",
  ink: "bg-ink",
  brand: "bg-brand",
  info: "bg-brand-blue",
  danger: "bg-danger",
};

/** Simple history timeline derived from invoice data. */
export function InvoiceHistory({ events }: { events: readonly HistoryEvent[] }) {
  return (
    <Card className="flex flex-col gap-2.5 p-[18px]">
      <h2 className="text-base font-semibold">Historial</h2>
      {events.length === 0 ? (
        <p className="text-sm text-muted">Sin eventos todavía.</p>
      ) : (
        events.map((event) => (
          <div key={event.id} className="flex gap-3 text-sm">
            <span
              className={`mt-1.5 size-2.5 shrink-0 rotate-45 ${TONE_CLASS[event.tone]}`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">{event.label}</span>
            <span className="shrink-0 whitespace-nowrap text-[13px] text-muted">
              {formatDate(event.date)}
            </span>
          </div>
        ))
      )}
    </Card>
  );
}
