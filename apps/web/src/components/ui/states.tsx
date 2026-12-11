import type { ReactNode } from "react";
import { ButtonLink } from "./button";

function EmptyCube() {
  return (
    <svg width="64" height="70" viewBox="-36 -42 72 84" aria-hidden="true">
      <polygon points="0,-40 34.6,-20 0,0 -34.6,-20" fill="#E6F0FE" />
      <polygon points="-34.6,-20 0,0 0,40 -34.6,20" fill="#CFE0FB" />
      <polygon points="0,0 34.6,-20 34.6,20 0,40" fill="#B3CDF6" />
    </svg>
  );
}

/** Empty list or section: title, hint and optional actions. */
export function EmptyState({ title, hint, actions }: { title: string; hint?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded border border-border bg-surface px-6 py-9 text-center">
      <EmptyCube />
      <strong className="text-base">{title}</strong>
      {hint && <span className="text-sm text-muted">{hint}</span>}
      {actions && <div className="flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}

/** Sections that only have sample data so far: real accounts see this instead of invented records. */
export function NotAvailableYet({ hint }: { hint: string }) {
  return (
    <EmptyState
      title="Todavía no está disponible"
      hint={hint}
      actions={
        <ButtonLink href="/app/novedades" variant="secondary">
          Ver en qué trabajamos
        </ButtonLink>
      }
    />
  );
}

export function ErrorState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2.5 rounded border border-[#f5c2c2] bg-surface px-6 py-9 text-center"
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-[#fde7e7] text-xl font-bold text-[#b42318]">
        !
      </span>
      <strong className="text-base">{title}</strong>
      {hint && <span className="text-sm text-muted">{hint}</span>}
      {action}
    </div>
  );
}

export function ListSkeleton({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-3 rounded border border-border bg-surface p-5">
      <span className="skeleton h-3.5 w-2/5 rounded-sm" />
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skeleton h-10 rounded-sm" />
      ))}
    </div>
  );
}
