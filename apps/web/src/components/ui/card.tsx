import type { ComponentProps, ReactNode } from "react";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`rounded border border-border bg-surface ${className}`} {...props} />;
}

/** Card header row: title on the left, an optional action on the right. */
export function CardHeader({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-[18px] py-4">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {action}
    </div>
  );
}

/** KPI tile from the component library. */
export function StatCard({
  label,
  value,
  footer,
  style,
}: {
  label: string;
  value: ReactNode;
  footer?: ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div className="rise flex flex-col gap-1.5 rounded border border-border bg-surface p-[18px]" style={style}>
      <span className="text-[13px] text-muted">{label}</span>
      <span className="font-display text-3xl font-bold">{value}</span>
      {footer && <span className="text-[13px] text-muted">{footer}</span>}
    </div>
  );
}
