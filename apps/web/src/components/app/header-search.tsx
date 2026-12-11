"use client";

import Form from "next/form";
import { useRef, useState } from "react";

function SearchIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
}

/** Global search box. Submitting opens the results page. */
export function SearchField({
  query = "",
  className = "",
  autoFocus = false,
}: {
  query?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <Form role="search" action="/app/buscar" className={className}>
      <label className="flex min-h-[42px] items-center gap-2 rounded border border-border px-3 text-muted focus-within:border-action">
        <SearchIcon size={16} />
        <span className="sr-only">Buscar</span>
        <input
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          autoFocus={autoFocus}
          enterKeyHint="search"
          placeholder="Buscar facturas, clientes, gastos…"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none max-md:text-base"
        />
      </label>
    </Form>
  );
}

/** Phones: an icon that turns the whole header into the search box. */
export function MobileSearch({ query }: { query?: string }) {
  const [open, setOpen] = useState(query !== undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Buscar"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex size-11 shrink-0 items-center justify-center rounded text-ink md:hidden"
      >
        <SearchIcon size={20} />
      </button>
      {open && (
        <div
          className="absolute inset-0 z-10 flex items-center gap-1 bg-surface px-2 md:hidden"
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          <SearchField query={query} autoFocus={!query} className="min-w-0 flex-1" />
          <button type="button" onClick={close} className="min-h-11 px-2.5 text-[15px] font-semibold text-link">
            Cancelar
          </button>
        </div>
      )}
    </>
  );
}
