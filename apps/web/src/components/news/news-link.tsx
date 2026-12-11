"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUnreadNews } from "./seen";

const NEWS_PATH = "/app/novedades";

/** Screen the news were opened from. Lost on a full reload, which falls back to the home screen. */
let returnTo = "/app";

/**
 * Header button to the news page, with a dot while there is something unread.
 * On the news page itself it goes back to the screen it was opened from.
 */
export function NewsLink({ latestId }: { latestId: string }) {
  const unread = useUnreadNews(latestId);
  const isOpen = usePathname() === NEWS_PATH;
  const label = isOpen ? "Cerrar novedades" : "Novedades";

  return (
    <Link
      href={isOpen ? returnTo : NEWS_PATH}
      onClick={() => {
        if (!isOpen) returnTo = window.location.pathname + window.location.search;
      }}
      aria-label={unread && !isOpen ? "Novedades (hay novedades sin leer)" : label}
      title={label}
      className={`relative flex size-11 shrink-0 lg:size-[42px] items-center justify-center rounded border ${
        isOpen ? "border-action bg-highlight text-highlight-ink" : "border-transparent text-ink hover:border-border-strong lg:border-border"
      }`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={isOpen ? "M6 6l12 12M18 6L6 18" : "M4 10v4h3l9 5V5l-9 5zM8 14.5V20h3v-4M19 9.5a4 4 0 0 1 0 5"} />
      </svg>
      {unread && !isOpen && (
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 size-3 lg:-right-1 lg:-top-1 rounded-full border-2 border-surface bg-brand-blue"
        />
      )}
    </Link>
  );
}
