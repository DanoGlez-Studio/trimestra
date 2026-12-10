import type { ReactNode } from "react";

/** Highlighted placeholder filled from client or profile data (matches design-ref). */
export function FilledField({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-[3px] bg-[var(--chip-info-bg)] px-[5px] py-px font-semibold text-[var(--chip-info-fg)]">
      {children}
    </span>
  );
}
