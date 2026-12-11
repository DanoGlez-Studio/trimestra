import type { ReactNode } from "react";

/** Highlighted placeholder filled from client or profile data (matches design-ref). */
export function FilledField({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-[3px] box-decoration-clone bg-highlight px-[5px] py-px font-semibold text-highlight-ink">
      {children}
    </span>
  );
}
