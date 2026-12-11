import type { ReactNode } from "react";

/** Plain data table that scrolls sideways on narrow screens. */
export function AdminTable({ label, columns, children }: { label: string; columns: string[]; children: ReactNode }) {
  return (
    <div className="relative overflow-x-auto border-t border-border" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead className="bg-surface-muted text-[13px] text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="whitespace-nowrap px-[18px] py-2.5 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-t [&_td]:border-border [&_td]:px-[18px] [&_td]:py-3">{children}</tbody>
      </table>
    </div>
  );
}

const formatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Madrid",
});

export const formatDay = (date: Date) => formatter.format(date);
