import { Card, CardHeader } from "@/components/ui/card";

export type DeadlineTone = "danger" | "warning" | "info";

export interface DeadlineItem {
  day: string;
  month: string;
  title: string;
  subtitle: string;
  tone: DeadlineTone;
  /** ISO date used only for sorting. */
  sortKey: string;
}

const DOT: Record<DeadlineTone, string> = {
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-brand-blue",
};

export function Deadlines({ items }: { items: DeadlineItem[] }) {
  return (
    <Card aria-label="Próximos plazos" className="flex flex-col">
      <CardHeader title="Próximos plazos y avisos" />
      {items.map((item, i) => (
        <div
          key={`${item.title}-${item.day}-${item.month}`}
          className="rise row-hover flex items-center gap-3.5 border-t border-border px-[18px] py-3 text-sm"
          style={{ animationDelay: `${(0.45 + i * 0.04).toFixed(2)}s` }}
        >
          <span className="flex w-[52px] flex-col rounded border border-border py-1 text-center">
            <strong className="text-[17px]">{item.day}</strong>
            <span className="text-[11px] text-muted">{item.month}</span>
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <strong className="font-semibold">{item.title}</strong>
            <span className="text-[13px] text-muted">{item.subtitle}</span>
          </span>
          <span className={`size-2 shrink-0 rounded-full ${DOT[item.tone]}`} aria-hidden="true" />
        </div>
      ))}
    </Card>
  );
}
