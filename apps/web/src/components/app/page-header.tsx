import type { ReactNode } from "react";
import { NewsLink } from "@/components/news/news-link";
import { LATEST_NEWS_ID } from "@/lib/news";
import { ThemeToggle } from "./theme-toggle";

/** Top bar of every app screen: title, subtitle, global search, news and theme toggle. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-border bg-surface px-7 py-5">
      <div className="flex flex-[1_1_260px] flex-col gap-0.5">
        <h1 className="font-display text-[26px] font-bold">{title}</h1>
        {subtitle && <span className="text-sm text-muted">{subtitle}</span>}
      </div>
      {actions}
      <form role="search" action="/app/buscar" className="w-[300px] max-sm:w-full">
        <label className="flex min-h-[42px] items-center gap-2 rounded border border-border px-3 text-muted">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <span className="sr-only">Buscar</span>
          <input
            type="search"
            name="q"
            placeholder="Buscar facturas, clientes, gastos…"
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none"
          />
        </label>
      </form>
      <NewsLink latestId={LATEST_NEWS_ID} />
      <ThemeToggle />
    </header>
  );
}
