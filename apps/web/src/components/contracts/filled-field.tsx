import type { ReactNode } from "react";

/** A field of a contract, highlighted: its value, or its name in a warning tone while it is empty. */
export function FilledField({ children, empty = false }: { children: ReactNode; empty?: boolean }) {
  const tone = empty
    ? "bg-[color-mix(in_srgb,var(--warning)_22%,transparent)] text-warning-text"
    : "bg-highlight text-highlight-ink";
  return (
    <span className={`rounded-[3px] box-decoration-clone px-[5px] py-px font-semibold ${tone}`}>
      {children}
    </span>
  );
}
