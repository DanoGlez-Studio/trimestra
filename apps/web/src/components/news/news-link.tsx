"use client";

import Link from "next/link";
import { useUnreadNews } from "./seen";

/** Header button to the news page, with a dot while there is something unread. */
export function NewsLink({ latestId }: { latestId: string }) {
  const unread = useUnreadNews(latestId);

  return (
    <Link
      href="/app/novedades"
      aria-label={unread ? "Novedades (hay novedades sin leer)" : "Novedades"}
      title="Novedades"
      className="relative flex size-[42px] items-center justify-center rounded border border-border text-ink"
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
        <path d="M4 10v4h3l9 5V5l-9 5zM8 14.5V20h3v-4M19 9.5a4 4 0 0 1 0 5" />
      </svg>
      {unread && (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-surface bg-brand-blue"
        />
      )}
    </Link>
  );
}
