import type { ReactNode } from "react";
import { NewsLink } from "@/components/news/news-link";
import { LATEST_NEWS_ID } from "@/lib/news";
import { MobileSearch, SearchField } from "./header-search";
import { ThemeToggle } from "./theme-toggle";

/**
 * Top bar of every app screen: title, subtitle, global search, news and theme toggle.
 *
 * Below 1024 px the title and the tools stay fixed in one compact row and the
 * actions go in a second row that scrolls away with the content; from there up
 * everything shares a single row (that is what `contents` and `order` do).
 */
export function PageHeader({
  title,
  shortTitle,
  subtitle,
  actions,
  wideActions = false,
  createAction,
  searchQuery,
}: {
  title: string;
  /** Replaces a title that does not fit on a phone. */
  shortTitle?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Many actions: they take a row of their own instead of pushing the search down. */
  wideActions?: boolean;
  /** Main "new…" button. Hidden on phones, where the navigation bar has "Crear". */
  createAction?: ReactNode;
  /** Current search, on the results page. */
  searchQuery?: string;
}) {
  return (
    <header className="max-lg:contents lg:flex lg:flex-wrap lg:items-center lg:gap-4 lg:border-b lg:border-border lg:bg-surface lg:px-7 lg:py-5">
      <div className="sticky top-(--app-top) z-10 flex h-14 shrink-0 items-center gap-1 border-b border-border bg-surface pl-4 pr-2 md:h-16 md:pl-6 lg:contents">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 lg:flex-[1_1_260px]">
          <h1 className="truncate font-display text-xl font-bold leading-tight md:text-2xl lg:whitespace-normal lg:text-[26px] lg:leading-normal">
            {shortTitle ? (
              <>
                <span className="md:hidden">{shortTitle}</span>
                <span className="max-md:hidden">{title}</span>
              </>
            ) : (
              title
            )}
          </h1>
          {subtitle && (
            <span className="truncate text-[13px] text-muted lg:whitespace-normal lg:text-sm">{subtitle}</span>
          )}
        </div>
        <div className="flex items-center gap-1 lg:order-3 lg:gap-2.5">
          <SearchField query={searchQuery} className="w-[220px] max-md:hidden 2xl:w-[300px]" />
          <MobileSearch key={searchQuery} query={searchQuery} />
          <NewsLink latestId={LATEST_NEWS_ID} />
          <ThemeToggle />
        </div>
      </div>
      {(actions || createAction) && (
        <div
          className={`flex flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-2 md:px-6 ${wideActions ? "lg:order-4 lg:basis-full" : "lg:order-2"} lg:border-0 lg:p-0 ${
            actions ? "" : "max-md:hidden"
          }`}
        >
          {actions}
          {createAction && <div className="max-md:hidden">{createAction}</div>}
        </div>
      )}
    </header>
  );
}
